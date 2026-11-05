"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import type { AssistantFile } from "./assistant-files"
import { settleAssistantAction, withAction } from "./assistant-actions"
import { type AssistantAction, askAssistantStream } from "./ask-assistant-stream"
import { type AssistantExchange, answeredExchange } from "./assistant-exchange"

// as the API's MAX_CONVERSATION_FILES: past it, the oldest files are no longer read
const MAX_CONVERSATION_FILES = 10
// as the API's MAX_CONVERSATION_ACTIONS
const MAX_CONVERSATION_ACTIONS = 50

/**
 * A quick conversation with Alvy, as the home asks it: not saved in Alvy's history, kept only while the
 * component is mounted. Each question goes with the answered ones before it, every file shared and every
 * action proposed so far, so follow-ups have their context, and its answer shows as it's written.
 * `confirm`/`dismiss` settle a proposed action. `reset` starts over and stops answers still on their way.
 */
export const useQuickAssistant = () => {
  const { activeOrganizationId } = useSession()
  const [exchanges, setExchanges] = useState<AssistantExchange[]>([])
  // answers to an older conversation are dropped
  const conversation = useRef(0)
  const nextId = useRef(1)
  const pending = useRef(new AbortController())

  const settle = (id: number, settled: AssistantExchange) =>
    setExchanges((current) => current.map((exchange) => (exchange.id === id ? settled : exchange)))

  const ask = async(question: string, files: AssistantFile[] = []) => {
    if (activeOrganizationId === null) {
      return
    }
    const current = conversation.current
    const id = nextId.current++
    const exchange = { id, question, files }
    const history = exchanges.flatMap((previous) => (previous.status === "answered" ? [{ question: previous.question, answer: previous.raw }] : []))
    const fileIds = [...exchanges.flatMap((previous) => previous.files), ...files].map((file) => file.id).slice(-MAX_CONVERSATION_FILES)
    const actionIds = exchanges.flatMap((previous) => previous.actions).map((action) => action.id).slice(-MAX_CONVERSATION_ACTIONS)

    // where the answer stands, shown again on each event
    let partial = ""
    let tool: string | null = null
    const actions: AssistantAction[] = []
    const show = () => {
      if (current === conversation.current) {
        settle(id, partial
          ? { ...exchange, actions: [...actions], status: "streaming", partial, tool }
          : { ...exchange, actions: [...actions], status: "thinking", tool })
      }
    }
    setExchanges((previous) => [...previous, { ...exchange, actions: [], status: "thinking", tool: null }])

    const result = await askAssistantStream(
      { handler: { targetOrganizationId: activeOrganizationId }, question, history, fileIds, actionIds },
      {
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
    if (current !== conversation.current) {
      return
    }
    settle(id, "answer" in result
      ? answeredExchange(exchange, result.answer)
      : { ...exchange, actions, status: "error", reason: result.failure })
  }

  const settleAction = async(actionId: number, how: "confirm" | "dismiss") => {
    if (activeOrganizationId === null) {
      return false
    }
    const updated = await settleAssistantAction(activeOrganizationId, actionId, how)
    if (updated) {
      setExchanges((current) => withAction(current, updated))
    }
    return updated !== null
  }

  const reset = () => {
    conversation.current++
    pending.current.abort()
    pending.current = new AbortController()
    setExchanges([])
  }

  // not carried into another organization
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reset()
  }, [activeOrganizationId])

  // stops the answer on its way when the home is left
  useEffect(() => () => pending.current.abort(), [])

  const confirm = (actionId: number) => settleAction(actionId, "confirm")
  const dismiss = (actionId: number) => settleAction(actionId, "dismiss")

  return { exchanges, ask, reset, confirm, dismiss }
}
