import client from "@/sdk/client"
import { notifyIssuesChanged } from "@/app/_lib/issues/issue-events"
import type { AssistantAction } from "./ask-assistant-stream"

/** A create-issue proposal as the person edited it, confirmed in place of what Alvy proposed. */
export type AssistantIssueEdits = NonNullable<Parameters<typeof client.assistant.confirmAssistantAction>[0]["issue"]>

/**
 * Confirms or dismisses an action Alvy proposed, a create-issue one possibly with the person's `issue` edits;
 * the action as it now stands, or `null` when the API refused (e.g. already settled elsewhere, or edits it can't take).
 */
export const settleAssistantAction = async(organizationId: number, actionId: number, how: "confirm" | "dismiss", issue?: AssistantIssueEdits): Promise<AssistantAction | null> => {
  const body = { handler: { targetOrganizationId: organizationId }, actionId }
  try {
    const { status, data } = how === "confirm"
      ? await client.assistant.confirmAssistantAction({ ...body, issue })
      : await client.assistant.dismissAssistantAction(body)
    if (status !== 200) {
      return null
    }
    // a confirmed action may have created or changed issues: the listings on the page load again
    if (how === "confirm") {
      notifyIssuesChanged()
    }
    return data
  } catch {
    return null
  }
}

/** The exchanges with `updated` in place of the action it updates. */
export const withAction = <T extends { actions: AssistantAction[] }>(exchanges: T[], updated: AssistantAction): T[] =>
  exchanges.map((exchange) => ({ ...exchange, actions: exchange.actions.map((action) => (action.id === updated.id ? updated : action)) }))
