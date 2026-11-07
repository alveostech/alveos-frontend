import client from "@/sdk/client"
import { recordingMimeType } from "@/app/_lib/recordings/recordings"

type AssistantFileMimeType = Parameters<typeof client.assistant.createAssistantFile>[0]["mimeType"]

/** A file uploaded for Alvy to read, that went (or goes) with a question; `url` plays a recording, when the API gives one. */
export type AssistantFile = { id: number, name: string, size: number, url?: string }

// Browsers often give no type for these
const TYPES_BY_EXTENSION: Record<string, string> = { md: "text/markdown", markdown: "text/markdown", txt: "text/plain" }

/** The file's type: a recording's as the API names it, otherwise the browser's, or the one its extension implies when it gives none. */
const mimeTypeOf = (file: File) =>
  (recordingMimeType(file) || file.type || TYPES_BY_EXTENSION[file.name.split(".").pop()?.toLowerCase() ?? ""] || "") as AssistantFileMimeType

/**
 * Uploads a file for Alvy to read in the organization: declares it (a recording with its duration), PUTs it
 * to the URL the API signs, then confirms it. A recording is then transcribed in the background, and can go
 * with a question meanwhile. `null` when any step fails, e.g. a type or size the API doesn't take.
 */
export const uploadAssistantFile = async(organizationId: number, file: File, durationSeconds?: number): Promise<AssistantFile | null> => {
  const handler = { targetOrganizationId: organizationId }
  try {
    const created = await client.assistant.createAssistantFile({
      handler,
      fileName: file.name,
      // the API answers 400 for a type it doesn't take
      mimeType: mimeTypeOf(file),
      size: file.size,
      durationSeconds,
    })
    if (created.status !== 200) {
      return null
    }
    // Content-Type is signed: it must match what was declared
    const upload = await fetch(created.data.uploadUrl, { method: "PUT", headers: { "Content-Type": mimeTypeOf(file) }, body: file })
    if (!upload.ok) {
      return null
    }
    const confirmed = await client.assistant.confirmAssistantFileUpload({ handler, fileId: created.data.file.id })
    if (confirmed.status !== 200) {
      return null
    }
    return { id: confirmed.data.id, name: confirmed.data.fileName, size: file.size }
  } catch {
    return null
  }
}

/** Names a recording's speakers (`null` goes back to the suggestion); its speakers as saved, or `null` when the API refused. */
export const nameAssistantFileSpeakers = async(organizationId: number, fileId: number, speakers: { label: string, name: string | null }[]) => {
  try {
    const { status, data } = await client.assistant.nameAssistantFileSpeakers({ handler: { targetOrganizationId: organizationId }, fileId, speakers })
    return status === 200 ? data.speakers : null
  } catch {
    return null
  }
}
