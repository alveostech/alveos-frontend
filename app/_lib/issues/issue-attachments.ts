import client from "@/sdk/client"
import type { MessageAttachment } from "./types"

type AttachmentMimeType = Parameters<typeof client.issues.createIssueAttachment>[0]["mimeType"]

/**
 * Uploads a file for a message on the issue: declares it, PUTs it to the URL the API signs, then
 * confirms it. `null` when any step fails, e.g. a type or size the API doesn't take.
 */
export const uploadIssueAttachment = async(issueId: number, file: File): Promise<MessageAttachment | null> => {
  const handler = { targetIssueId: issueId }
  try {
    const created = await client.issues.createIssueAttachment({
      handler,
      issueId,
      fileName: file.name,
      // the API answers 400 for a type it doesn't take
      mimeType: file.type as AttachmentMimeType,
      size: file.size,
    })
    if (created.status !== 200) {
      return null
    }
    // Content-Type is signed: it must match what was declared
    const upload = await fetch(created.data.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file })
    if (!upload.ok) {
      return null
    }
    const confirmed = await client.issues.confirmIssueAttachmentUpload({ handler, attachmentId: created.data.attachment.id })
    if (confirmed.status !== 200) {
      return null
    }
    const { id, fileName, size } = confirmed.data
    return { id, issueId, fileName, size }
  } catch {
    return null
  }
}

/** Downloads an attachment under its own name; `false` when the API doesn't give its URL. */
export const downloadIssueAttachment = async({ id, issueId }: MessageAttachment) => {
  try {
    const { status, data } = await client.issues.getIssueAttachmentDownloadUrl({ handler: { targetIssueId: issueId }, attachmentId: id })
    if (status !== 200) {
      return false
    }
    // served as an attachment: the browser saves it and stays on the page
    window.location.assign(data.url)
    return true
  } catch {
    return false
  }
}
