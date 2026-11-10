import client from "@/sdk/client"
import type { CreationDraftFileSchema, CreationDraftSchema, OrganizationProposalSchema, ProjectProposalSchema } from "@/sdk/api"
import { parseEvent, postStream } from "@/app/_lib/assistant/ask-assistant-stream"
import { recordingMimeType } from "@/app/_lib/recordings/recordings"

export type CreationDraft = CreationDraftSchema
export type CreationDraftFile = CreationDraftFileSchema
export type OrganizationProposal = OrganizationProposalSchema
export type ProjectProposal = ProjectProposalSchema

/** What the proposal looks like after a change by the model, streamed while it answers. */
export type ProposalUpdate = Pick<CreationDraft, "organizationProposal" | "projectProposal" | "missing">

export type DraftStreamHandlers = {
  onText: (text: string) => void
  onProposal: (update: ProposalUpdate) => void
}

export type DraftStreamResult = { draft: CreationDraft } | { failure: "credits" | "unavailable" | "failed" | "refused" }

type DraftFileMimeType = Parameters<typeof client.creationDrafts.createCreationDraftFile>[0]["mimeType"]

// Browsers often give no type for these
const TYPES_BY_EXTENSION: Record<string, string> = { md: "text/markdown", markdown: "text/markdown", txt: "text/plain" }

const mimeTypeOf = (file: File) =>
  (recordingMimeType(file) || file.type || TYPES_BY_EXTENSION[file.name.split(".").pop()?.toLowerCase() ?? ""] || "") as DraftFileMimeType

/**
 * Uploads a file to a draft: declares it (a recording with its duration), PUTs it to the URL the API signs,
 * then confirms it. A recording is then transcribed in the background. `null` when any step fails.
 */
export const uploadCreationDraftFile = async(draftId: number, file: File, durationSeconds?: number): Promise<CreationDraftFile | null> => {
  try {
    const created = await client.creationDrafts.createCreationDraftFile({ draftId, fileName: file.name, mimeType: mimeTypeOf(file), size: file.size, durationSeconds })
    if (created.status !== 200) {
      return null
    }
    // Content-Type is signed: it must match what was declared
    const upload = await fetch(created.data.uploadUrl, { method: "PUT", headers: { "Content-Type": mimeTypeOf(file) }, body: file })
    if (!upload.ok) {
      return null
    }
    const confirmed = await client.creationDrafts.confirmCreationDraftFileUpload({ draftId, fileId: created.data.file.id })
    return confirmed.status === 200 ? confirmed.data : null
  } catch {
    return null
  }
}

/**
 * Sends a message (and files) in a draft's conversation through `sendCreationDraftMessageStream`: each piece of
 * the answer goes to `onText`, each change of the proposal to `onProposal`. A plain `fetch`, as the SDK client can't
 * read a stream. `refused` is the API refusing the message before answering (e.g. too many messages).
 */
export const sendCreationDraftMessage = async(
  body: { draftId: number, text: string, fileIds: number[] },
  { onText, onProposal }: DraftStreamHandlers,
  signal?: AbortSignal,
): Promise<DraftStreamResult> => {
  let response: Response
  try {
    response = await postStream("/creation-drafts/messages/stream", body, signal)
  } catch {
    return { failure: "failed" }
  }
  if (!response.ok || !response.body) {
    return { failure: response.status >= 400 && response.status < 500 ? "refused" : "failed" }
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffered = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) {
        return { failure: "failed" }
      }
      buffered += value
      const blocks = buffered.split("\n\n")
      buffered = blocks.pop() ?? ""
      for (const block of blocks) {
        const parsed = parseEvent(block)
        if (parsed?.event === "delta") {
          onText((parsed.data as { text: string }).text)
        } else if (parsed?.event === "proposal") {
          onProposal(parsed.data as ProposalUpdate)
        } else if (parsed?.event === "done") {
          return { draft: parsed.data as CreationDraft }
        } else if (parsed?.event === "error") {
          return { failure: (parsed.data as { reason: "credits" | "unavailable" | "failed" }).reason }
        }
      }
    }
  } catch {
    return { failure: "failed" }
  }
}
