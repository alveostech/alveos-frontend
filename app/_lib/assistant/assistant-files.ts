import client from "@/sdk/client"

type AssistantFileMimeType = Parameters<typeof client.assistant.createAssistantFile>[0]["mimeType"]

/**
 * A file that went with a question. `id` when it was uploaded, so Alvy can read it: the API doesn't take
 * audio, video or emails yet, and the mock activities' files were never uploaded. `url` plays a
 * recording in this browser, until the page reloads.
 */
export type AssistantFile = { id?: number, name: string, size: number, url?: string }

// Browsers often give no type for these
const TYPES_BY_EXTENSION: Record<string, string> = { md: "text/markdown", markdown: "text/markdown", txt: "text/plain" }

/** The file's type, or the one its extension implies when the browser gives none. */
const mimeTypeOf = (file: File) =>
  (file.type || TYPES_BY_EXTENSION[file.name.split(".").pop()?.toLowerCase() ?? ""] || "") as AssistantFileMimeType

/**
 * Uploads a file for Alvy to read in the organization: declares it, PUTs it to the URL the API signs,
 * then confirms it. `null` when any step fails, e.g. a type or size the API doesn't take.
 */
export const uploadAssistantFile = async(organizationId: number, file: File): Promise<AssistantFile | null> => {
  const handler = { targetOrganizationId: organizationId }
  try {
    const created = await client.assistant.createAssistantFile({
      handler,
      fileName: file.name,
      // the API answers 400 for a type it doesn't take
      mimeType: mimeTypeOf(file),
      size: file.size,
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
