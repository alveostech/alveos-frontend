"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import type { AssistantFile } from "./assistant-files"
import { settleAssistantAction, withAction } from "./assistant-actions"
import { deleteConversation, fetchConversation, fetchConversations, renameConversation } from "./assistant-conversations"
import { type AssistantActivity, type AssistantActivitySummary, type AssistantExchange, answeredExchange } from "./assistant-exchange"
import { type AssistantAction, askAssistantStream } from "./ask-assistant-stream"

/**
 * Alvy's saved conversations in the active organization (the Alvy page's history) and the one on screen.
 * The API keeps each question with its answer, files and actions, so a follow-up only sends the question
 * and its new files; the answer shows as it's written. `open` shows a saved one, `reset` starts a new one
 * (saved with its first question); an answer still on its way to one no longer on screen is saved all the
 * same. `activities` is null until loaded.
 */
export const useAssistant = () => {
  const { activeOrganizationId } = useSession()
  const [activities, setActivities] = useState<AssistantActivitySummary[] | null>(null)
  // the one picked in the history, shown once loaded
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [active, setActive] = useState<AssistantActivity | null>(null)
  // bumped whenever another conversation comes on screen: what was on its way to the old one stays off it
  const screen = useRef(0)
  // bumped on another organization: its answers and lists are dropped
  const organizationGeneration = useRef(0)
  // negative: they can't clash with the ids of saved questions
  const nextLocalId = useRef(-1)
  const pending = useRef(new AbortController())

  const exchanges = active?.exchanges ?? []

  const reloadList = async() => {
    if (activeOrganizationId === null) {
      return
    }
    const generation = organizationGeneration.current
    const list = await fetchConversations(activeOrganizationId)
    if (list && generation === organizationGeneration.current) {
      setActivities(list)
    }
  }

  /** Loads a saved conversation again, if it's still the one on screen (its tickets change as actions are settled). */
  const reloadActive = async(conversationId: number, token = screen.current) => {
    if (activeOrganizationId === null) {
      return
    }
    const loaded = await fetchConversation(activeOrganizationId, conversationId)
    if (loaded && token === screen.current) {
      setActive((current) => (current?.id === conversationId ? loaded : current))
    }
  }

  const open = async(conversationId: number) => {
    if (activeOrganizationId === null) {
      return
    }
    const token = ++screen.current
    setSelectedId(conversationId)
    const loaded = await fetchConversation(activeOrganizationId, conversationId)
    if (token !== screen.current) {
      return
    }
    if (loaded) {
      setActive(loaded)
    } else {
      // gone meanwhile (deleted in another tab)
      setSelectedId(null)
      setActive(null)
      void reloadList()
    }
  }

  const reset = () => {
    screen.current++
    setSelectedId(null)
    setActive(null)
  }

  const ask = async(question: string, files: AssistantFile[] = []) => {
    if (activeOrganizationId === null) {
      return
    }
    const token = screen.current
    const onScreen = () => token === screen.current
    const id = nextLocalId.current--
    const exchange = { id, question, files }
    let conversationId = active?.id ?? null

    const settle = (settled: AssistantExchange) => {
      if (onScreen()) {
        setActive((current) => current && { ...current, exchanges: current.exchanges.map((item) => (item.id === id ? settled : item)) })
      }
    }
    const asked: AssistantExchange = { ...exchange, actions: [], status: "thinking", tool: null }
    setActive((current) => (current
      ? { ...current, exchanges: [...current.exchanges, asked] }
      : { id: null, title: question, tickets: [], transcripts: [], exchanges: [asked] }))

    // where the answer stands, shown again on each event
    let partial = ""
    let tool: string | null = null
    const actions: AssistantAction[] = []
    const show = () => settle(partial
      ? { ...exchange, actions: [...actions], status: "streaming", partial, tool }
      : { ...exchange, actions: [...actions], status: "thinking", tool })

    const result = await askAssistantStream(
      {
        handler: { targetOrganizationId: activeOrganizationId },
        question,
        fileIds: files.map((file) => file.id),
        ...conversationId === null ? { save: true } : { conversationId },
      },
      {
        onConversation: (saved) => {
          conversationId = saved.id
          if (onScreen()) {
            setSelectedId(saved.id)
            setActive((current) => current && { ...current, id: saved.id, title: current.id === null ? saved.title : current.title })
          }
          // to the top of the history right away, with its counts once the answer is in
          setActivities((current) => {
            const existing = current?.find((item) => item.id === saved.id)
            const summary = existing ?? { id: saved.id, title: saved.title, fileNames: [], ticketCount: 0, toConfirmCount: 0 }
            return [
              { ...summary, updatedAt: new Date().toISOString(), fileNames: [...summary.fileNames, ...files.map((file) => file.name)] },
              ...(current ?? []).filter((item) => item.id !== saved.id),
            ]
          })
        },
        onText: (text) => {
          partial += text
          tool = null
          show()
        },
        onTool: (name) => {
          tool = name
          show()
        },
        onAction: (action) => {
          actions.push(action)
          show()
        },
      },
      pending.current.signal,
    )
    settle("answer" in result
      ? answeredExchange(exchange, result.answer)
      : { ...exchange, actions, status: "error", reason: result.failure })
    if (conversationId !== null) {
      // the saved question and the tickets its actions make
      void reloadList()
      void reloadActive(conversationId, token)
    }
  }

  /** Confirms or dismisses a proposed action; `false` when the API refused (e.g. already settled elsewhere). */
  const settleAction = async(actionId: number, how: "confirm" | "dismiss") => {
    if (activeOrganizationId === null) {
      return false
    }
    const updated = await settleAssistantAction(activeOrganizationId, actionId, how)
    if (!updated) {
      return false
    }
    setActive((current) => current && { ...current, exchanges: withAction(current.exchanges, updated) })
    if (active?.id != null) {
      void reloadActive(active.id)
      void reloadList()
    }
    return true
  }

  /** Renames a saved conversation at once, back as it was if the API refuses. */
  const rename = async(conversationId: number, title: string) => {
    if (activeOrganizationId === null) {
      return
    }
    const named = <T extends { id: number | null, title: string }>(item: T) => (item.id === conversationId ? { ...item, title } : item)
    setActivities((current) => current && current.map(named))
    setActive((current) => current && named(current))
    if (!await renameConversation(activeOrganizationId, conversationId, title)) {
      void reloadList()
      void reloadActive(conversationId)
    }
  }

  /** Deletes a saved conversation at once, back in the history if the API refuses. */
  const remove = async(conversationId: number) => {
    if (activeOrganizationId === null) {
      return
    }
    setActivities((current) => current && current.filter((item) => item.id !== conversationId))
    if (active?.id === conversationId || selectedId === conversationId) {
      reset()
    }
    if (!await deleteConversation(activeOrganizationId, conversationId)) {
      void reloadList()
    }
  }

  // The history outlives the page, so it must not follow the user into another organization.
  useEffect(() => {
    organizationGeneration.current++
    screen.current++
    pending.current.abort()
    pending.current = new AbortController()
    /* eslint-disable react-hooks/set-state-in-effect */
    setSelectedId(null)
    setActive(null)
    setActivities(null)
    /* eslint-enable react-hooks/set-state-in-effect */
    if (activeOrganizationId === null) {
      return
    }
    const generation = organizationGeneration.current
    void fetchConversations(activeOrganizationId).then((list) => {
      if (generation === organizationGeneration.current) {
        setActivities(list ?? [])
      }
    })
  }, [activeOrganizationId])

  const confirm = (actionId: number) => settleAction(actionId, "confirm")
  const dismiss = (actionId: number) => settleAction(actionId, "dismiss")

  return {
    activities,
    /** The one picked in the history, maybe still loading; null for a new one not saved yet. */
    activeId: selectedId,
    active,
    exchanges,
    ask,
    open: (conversationId: number) => void open(conversationId),
    reset,
    rename: (conversationId: number, title: string) => void rename(conversationId, title),
    remove: (conversationId: number) => void remove(conversationId),
    confirm,
    dismiss,
  }
}
