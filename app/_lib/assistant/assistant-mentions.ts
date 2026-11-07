import client from "@/sdk/client"

/** Something Alvy can be pointed at in a question: an issue, department, project or knowledge item; `ref` goes after "@". */
export type AssistantMention = Awaited<ReturnType<typeof client.assistant.searchAssistantMentions>>["data"][number]

/**
 * What the person can mention to Alvy: without `q`, their open issues, departments and projects; with it, the
 * issues, departments, projects and knowledge items that match. `null` when the API didn't answer.
 */
export const searchAssistantMentions = async(organizationId: number, q?: string): Promise<AssistantMention[] | null> => {
  try {
    const { status, data } = await client.assistant.searchAssistantMentions({ handler: { targetOrganizationId: organizationId }, q: q?.trim() || undefined })
    return status === 200 ? data : null
  } catch {
    return null
  }
}
