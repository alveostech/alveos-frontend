import client from "@/sdk/client"

/** A reply drafted by the language model for the issue's requester; `null` when it couldn't be drafted. */
export const draftIssueReply = async(issueId: number): Promise<string | null> => {
  try {
    const { status, data } = await client.issues.draftIssueReply({ handler: { targetIssueId: issueId }, issueId })
    return status === 200 && data.body ? data.body : null
  } catch {
    return null
  }
}
