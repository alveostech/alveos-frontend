import client from "@/sdk/client"
import type { IssueProposalSchema } from "@/sdk/api"
import { uploadCreationDraftFile } from "@/app/_lib/creation-drafts/creation-drafts"
import { checkRecording, isRecordingFile } from "@/app/_lib/recordings/recordings"

export type IssueProposal = IssueProposalSchema

/** Why a file couldn't fill in the form: not uploaded, unreadable by the model, or the model off (worth retrying). */
export type IssueDraftFailure = "upload" | "unreadable" | "unavailable" | "failed"

// a recording is transcribed first: checked this often, for this long at most
const POLL_MS = 2000
const POLL_LIMIT_MS = 10 * 60 * 1000

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Starts an issue draft in the department and uploads `file` to it: the draft whose id `createIssue` takes,
 * the file becoming the issue's first source. `null` when the file can't be uploaded (e.g. a recording too long).
 */
export const startIssueDraft = async(departmentId: number, file: File): Promise<number | null> => {
  let durationSeconds: number | undefined
  if (isRecordingFile(file)) {
    const check = await checkRecording(file)
    if ("refusal" in check) {
      return null
    }
    durationSeconds = check.durationSeconds
  }
  try {
    const { status, data: draft } = await client.creationDrafts.createIssueDraft({ handler: { targetDepartmentId: departmentId } })
    if (status !== 200) {
      return null
    }
    if (!await uploadCreationDraftFile(draft.id, file, durationSeconds)) {
      discardIssueDraft(draft.id)
      return null
    }
    return draft.id
  } catch {
    return null
  }
}

/**
 * The fields the model reads in the draft's file for an issue of `typeId`. Waits while a recording is
 * transcribed (the API answers 409 until then); stops quietly once `signal` aborts.
 */
export const analyzeIssueDraft = async(draftId: number, typeId: number, signal: AbortSignal): Promise<{ proposal: IssueProposal } | { failure: IssueDraftFailure } | null> => {
  const deadline = Date.now() + POLL_LIMIT_MS
  try {
    while (!signal.aborted) {
      const { status, data } = await client.creationDrafts.analyzeIssueDraft({ draftId, typeId })
      if (status === 200) {
        return { proposal: data }
      }
      if (status === 400) {
        return { failure: "unreadable" }
      }
      if (status === 503) {
        return { failure: "unavailable" }
      }
      if (status !== 409 || Date.now() > deadline) {
        return { failure: "failed" }
      }
      await wait(POLL_MS)
    }
    return null
  } catch {
    return { failure: "failed" }
  }
}

/** Throws a draft away, with its file: best effort, it's deleted anyway after a week. */
export const discardIssueDraft = (draftId: number) => {
  void client.creationDrafts.discardCreationDraft({ draftId }).catch(() => undefined)
}
