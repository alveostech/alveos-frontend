"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import { type AssistantFile, nameAssistantFileSpeakers } from "./assistant-files"
import { type AssistantIssueEdits, settleAssistantAction, withAction } from "./assistant-actions"
import { deleteConversation, fetchConversation, fetchConversations, renameConversation } from "./assistant-conversations"
import {
  type AssistantActivity,
  type AssistantActivitySummary,
  type AssistantExchange,
  type AssistantTranscript,
  answeredExchange,
} from "./assistant-exchange"
import { type AssistantAction, askAssistantStream, followAssistantExchange, stopAssistantExchange } from "./ask-assistant-stream"

// while one of the conversation's recordings is transcribed, the conversation is loaded again this often
const TRANSCRIPTION_POLL_MS = 5000
// and this often while its answer is written by an API instance that can't stream it here
const ANSWER_POLL_MS = 2000

const isWorking = (exchange: AssistantExchange | undefined) => exchange?.status === "thinking" || exchange?.status === "streaming"

/** A recording whose transcript came in while its conversation was on screen. */
export type TranscribedRecording = { fileId: number, fileName: string }

/**
 * Notes where each recording of a loaded conversation stands, in `statuses`, and returns those that went from
 * processing to ready since it was last loaded.
 */
const noteTranscripts = (statuses: Map<number, AssistantTranscript["status"]>, loaded: AssistantActivity): TranscribedRecording[] => {
  const ready = loaded.transcripts.filter(({ fileId, status }) => status === "ready" && statuses.get(fileId) === "processing")
  for (const { fileId, status } of loaded.transcripts) {
    statuses.set(fileId, status)
  }
  return ready.map(({ fileId, fileName }) => ({ fileId, fileName }))
}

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
  // where the on-screen conversation's recordings stood when last loaded, to tell which just got their transcript
  const transcriptStatuses = useRef(new Map<number, AssistantTranscript["status"]>())
  const [transcribed, setTranscribed] = useState<TranscribedRecording[]>([])
  // the saved question whose answer is being streamed on screen (asked, or followed again): it can be stopped
  const [streamingExchangeId, setStreamingExchangeId] = useState<number | null>(null)
  // answers being written by an API instance that can't stream them here: followed by loading the conversation
  const [answeredElsewhere, setAnsweredElsewhere] = useState<number[]>([])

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
      const ready = noteTranscripts(transcriptStatuses.current, loaded)
      setActive((current) => (current?.id === conversationId ? loaded : current))
      if (ready.length > 0) {
        setTranscribed((current) => [...current, ...ready])
      }
    }
  }

  /**
   * Follows again the answer of a saved question still being written (e.g. after a reload): what it has
   * so far, then the rest as it's written; the conversation is loaded again at the end. When this API
   * instance can't stream it, the conversation is loaded again every couple of seconds instead.
   */
  const follow = async(conversationId: number, exchangeId: number, token: number) => {
    if (activeOrganizationId === null) {
      return
    }
    let partial = ""
    let tool: string | null = null
    let actions: AssistantAction[] = []
    const show = () => setActive((current) => (current?.id !== conversationId || token !== screen.current
      ? current
      : {
        ...current,
        exchanges: current.exchanges.map((item) => {
          if (item.id !== exchangeId) {
            return item
          }
          const base = { id: item.id, question: item.question, files: item.files, actions: [...actions] }
          return partial ? { ...base, status: "streaming", partial, tool } : { ...base, status: "thinking", tool }
        }),
      }))

    setStreamingExchangeId(exchangeId)
    const result = await followAssistantExchange(activeOrganizationId, exchangeId, {
      onSnapshot: (snapshot) => {
        partial = snapshot.text
        tool = snapshot.tool
        actions = [...snapshot.actions]
        show()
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
    }, pending.current.signal)
    setStreamingExchangeId((current) => (current === exchangeId ? null : current))
    if (token !== screen.current) {
      return
    }
    if ("failure" in result && result.failure === "notHere") {
      setAnsweredElsewhere((current) => [...current, exchangeId])
      return
    }
    // done (or failed): as it was saved
    void reloadActive(conversationId, token)
  }

  /** Shows a saved conversation; `false` when it's gone (or the API didn't answer). */
  const open = async(conversationId: number) => {
    if (activeOrganizationId === null) {
      return false
    }
    const token = ++screen.current
    setSelectedId(conversationId)
    setTranscribed([])
    setStreamingExchangeId(null)
    setAnsweredElsewhere([])
    transcriptStatuses.current = new Map()
    const loaded = await fetchConversation(activeOrganizationId, conversationId)
    if (token !== screen.current) {
      // another one came on screen meanwhile
      return true
    }
    if (loaded) {
      noteTranscripts(transcriptStatuses.current, loaded)
      setActive(loaded)
      // its last answer still being written: follow it again
      const last = loaded.exchanges.at(-1)
      if (last && isWorking(last)) {
        void follow(conversationId, last.id, token)
      }
      return true
    }
    // gone meanwhile (deleted in another tab)
    setSelectedId(null)
    setActive(null)
    void reloadList()
    return false
  }

  const reset = () => {
    screen.current++
    setSelectedId(null)
    setActive(null)
    setTranscribed([])
    setStreamingExchangeId(null)
    setAnsweredElsewhere([])
    transcriptStatuses.current = new Map()
  }

  /** Asks Alvy, in `departmentId` (one of the person's: the default for the tickets it proposes) when given. */
  const ask = async(question: string, files: AssistantFile[] = [], departmentId?: number) => {
    if (activeOrganizationId === null) {
      return
    }
    const token = screen.current
    const onScreen = () => token === screen.current
    const id = nextLocalId.current--
    const exchange = { id, question, files }
    let conversationId = active?.id ?? null
    let savedExchangeId: number | null = null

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
        departmentId,
        ...conversationId === null ? { save: true } : { conversationId },
      },
      {
        onConversation: (saved) => {
          conversationId = saved.id
          savedExchangeId = saved.exchangeId
          if (onScreen()) {
            setStreamingExchangeId(saved.exchangeId)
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
    setStreamingExchangeId((current) => (current !== null && current === savedExchangeId ? null : current))
    settle("answer" in result
      ? answeredExchange(exchange, result.answer)
      : { ...exchange, actions, status: "error", reason: result.failure })
    if (conversationId !== null) {
      // the saved question and the tickets its actions make
      void reloadList()
      void reloadActive(conversationId, token)
    }
  }

  /** Confirms (with the person's `issue` edits, if any) or dismisses a proposed action; `false` when the API refused (e.g. already settled elsewhere). */
  const settleAction = async(actionId: number, how: "confirm" | "dismiss", issue?: AssistantIssueEdits) => {
    if (activeOrganizationId === null) {
      return false
    }
    const updated = await settleAssistantAction(activeOrganizationId, actionId, how, issue)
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
    setTranscribed([])
    setStreamingExchangeId(null)
    setAnsweredElsewhere([])
    /* eslint-enable react-hooks/set-state-in-effect */
    transcriptStatuses.current = new Map()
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

  // Loads the conversation again while it changes on its own: an answer written by an API instance that can't
  // stream it here (often), or a recording being transcribed, until each is done.
  const lastExchange = active?.exchanges.at(-1)
  const answeringElsewhere = lastExchange !== undefined && isWorking(lastExchange) && answeredElsewhere.includes(lastExchange.id)
  // Not while an answer is streamed here: asked in this tab (its local, negative id) or followed again. A loaded copy
  // would replace the question shown under its local id, and the text being written would stop showing. Its end
  // loads the conversation again anyway.
  const answeringHere = lastExchange !== undefined && isWorking(lastExchange)
    && (lastExchange.id < 0 || lastExchange.id === streamingExchangeId)
  const transcribing = active?.transcripts.some(({ status }) => status === "processing") ?? false
  const pollIn = active?.id != null && !answeringHere && (answeringElsewhere || transcribing) ? active.id : null
  const pollMs = answeringElsewhere ? ANSWER_POLL_MS : TRANSCRIPTION_POLL_MS
  useEffect(() => {
    if (activeOrganizationId === null || pollIn === null) {
      return
    }
    const token = screen.current
    const interval = setInterval(() => void fetchConversation(activeOrganizationId, pollIn).then((loaded) => {
      if (!loaded || token !== screen.current) {
        return
      }
      const ready = noteTranscripts(transcriptStatuses.current, loaded)
      setActive((current) => (current?.id === pollIn ? loaded : current))
      if (ready.length > 0) {
        setTranscribed((current) => [...current, ...ready])
      }
    }), pollMs)
    return () => clearInterval(interval)
  }, [activeOrganizationId, pollIn, pollMs])

  /** Stops the answer being written, keeping what's written so far; whether the API stopped it. */
  const stop = async() => {
    if (activeOrganizationId === null || streamingExchangeId === null) {
      return false
    }
    return stopAssistantExchange(activeOrganizationId, streamingExchangeId)
  }

  /** Names the speakers of one of the conversation's recordings; whether they were saved. */
  const nameSpeakers = async(fileId: number, names: { label: string, name: string | null }[]) => {
    if (activeOrganizationId === null || active?.id == null) {
      return false
    }
    const saved = await nameAssistantFileSpeakers(activeOrganizationId, fileId, names)
    if (saved) {
      void reloadActive(active.id)
    }
    return saved !== null
  }

  /** Stops telling that a recording's transcript came in, e.g. once it's been asked about. */
  const dismissTranscribed = (fileId: number) => setTranscribed((current) => current.filter((recording) => recording.fileId !== fileId))

  const confirm = (actionId: number, issue?: AssistantIssueEdits) => settleAction(actionId, "confirm", issue)
  const dismiss = (actionId: number) => settleAction(actionId, "dismiss")

  return {
    activities,
    /** The one picked in the history, maybe still loading; null for a new one not saved yet. */
    activeId: selectedId,
    active,
    exchanges,
    ask,
    open,
    reset,
    rename: (conversationId: number, title: string) => void rename(conversationId, title),
    remove: (conversationId: number) => void remove(conversationId),
    confirm,
    dismiss,
    /** Recordings whose transcript came in while the conversation was on screen: Alvy hasn't read them yet. */
    transcribed,
    dismissTranscribed,
    nameSpeakers,
    /** Whether the answer being written can be stopped (a saved question's, streamed on screen). */
    stoppable: streamingExchangeId !== null,
    stop,
  }
}
