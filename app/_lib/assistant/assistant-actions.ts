import client from "@/sdk/client"
import type { AssistantAction } from "./ask-assistant-stream"

/** Confirms or dismisses an action Alvy proposed; the action as it now stands, or `null` when the API refused (e.g. already settled elsewhere). */
export const settleAssistantAction = async(organizationId: number, actionId: number, how: "confirm" | "dismiss"): Promise<AssistantAction | null> => {
  const body = { handler: { targetOrganizationId: organizationId }, actionId }
  try {
    const { status, data } = how === "confirm"
      ? await client.assistant.confirmAssistantAction(body)
      : await client.assistant.dismissAssistantAction(body)
    return status === 200 ? data : null
  } catch {
    return null
  }
}

/** The exchanges with `updated` in place of the action it updates. */
export const withAction = <T extends { actions: AssistantAction[] }>(exchanges: T[], updated: AssistantAction): T[] =>
  exchanges.map((exchange) => ({ ...exchange, actions: exchange.actions.map((action) => (action.id === updated.id ? updated : action)) }))
