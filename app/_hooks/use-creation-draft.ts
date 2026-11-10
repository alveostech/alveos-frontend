import { useCallback, useEffect, useRef, useState } from "react"
import client from "@/sdk/client"
import { isAcceptedAlvyFile } from "@/app/_components/alvy-composer/use-alvy-files"
import {
  type CreationDraft,
  type CreationDraftFile,
  type OrganizationProposal,
  type ProjectProposal,
  sendCreationDraftMessage,
  uploadCreationDraftFile,
} from "@/app/_lib/creation-drafts/creation-drafts"
import { checkRecording, isRecordingFile } from "@/app/_lib/recordings/recordings"

/** A file added to the draft: uploading, uploaded (`file`), or refused by the API. */
export type DraftFileItem = { key: number, name: string } & (
  | { status: "uploading" }
  | { status: "ready", file: CreationDraftFile }
  | { status: "failed" }
)

/** A message as shown: the saved ones, plus the answer being written. */
export type DraftMessage = { role: "user" | "assistant", text: string, streaming?: boolean }

export type DraftFailure = "load" | "credits" | "unavailable" | "failed" | "refused" | "save"

// an edit is saved once the person stops typing for this long
const SAVE_DELAY_MS = 600

/**
 * A creation draft being worked on: `start` gets it (a new one, or the person's open one). Files are uploaded
 * as they're added and go with the next message; the answer is streamed, and the proposal follows the model's
 * changes. The person's own edits of the proposal are saved shortly after they stop.
 */
export const useCreationDraft = (start: (() => Promise<CreationDraft | null>) | null) => {
  const [draft, setDraft] = useState<CreationDraft | null>(null)
  const [files, setFiles] = useState<DraftFileItem[]>([])
  // uploaded since the last message: they go with the next one
  const [unsentFileIds, setUnsentFileIds] = useState<number[]>([])
  const [rejected, setRejected] = useState(0)
  const [partial, setPartial] = useState<string | null>(null)
  const [failure, setFailure] = useState<DraftFailure | null>(null)
  const nextKey = useRef(1)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const aborted = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!start) {
      return
    }
    let cancelled = false
    void start().then((loaded) => {
      if (cancelled) {
        return
      }
      if (!loaded) {
        setFailure("load")
        return
      }
      setDraft(loaded)
      setFiles(loaded.files.map((file) => ({ key: nextKey.current++, name: file.fileName, status: "ready", file })))
      const sent = new Set(loaded.messages.flatMap(({ fileIds }) => fileIds))
      setUnsentFileIds(loaded.files.filter(({ id }) => !sent.has(id)).map(({ id }) => id))
    })
    return () => {
      cancelled = true
      aborted.current?.abort()
    }
  }, [start])

  const draftId = draft?.id ?? null

  const addFiles = useCallback(async(added: File[]) => {
    if (draftId === null) {
      return
    }
    const accepted = added.filter(isAcceptedAlvyFile)
    // a recording's duration is read before it's uploaded: too long, or unreadable, it's refused here
    const checked = await Promise.all(accepted.map(async(file) => {
      if (!isRecordingFile(file)) {
        return { file, durationSeconds: undefined }
      }
      const check = await checkRecording(file)
      return "refusal" in check ? null : { file, durationSeconds: check.durationSeconds }
    }))
    const toUpload = checked.flatMap((item) => item ?? [])
    setRejected(added.length - toUpload.length)

    for (const { file, durationSeconds } of toUpload) {
      const key = nextKey.current++
      setFiles((current) => [...current, { key, name: file.name, status: "uploading" }])
      void uploadCreationDraftFile(draftId, file, durationSeconds).then((uploaded) => {
        setFiles((current) => current.map((item) => item.key !== key
          ? item
          : uploaded ? { key, name: file.name, status: "ready", file: uploaded } : { key, name: file.name, status: "failed" }))
        if (uploaded) {
          setUnsentFileIds((current) => [...current, uploaded.id])
        }
      })
    }
  }, [draftId])

  const removeFile = async(item: DraftFileItem) => {
    setFiles((current) => current.filter(({ key }) => key !== item.key))
    if (item.status === "ready" && draftId !== null) {
      setUnsentFileIds((current) => current.filter((id) => id !== item.file.id))
      await client.creationDrafts.deleteCreationDraftFile({ draftId, fileId: item.file.id }).catch(() => undefined)
    }
  }

  const send = async(text: string) => {
    if (!draft || partial !== null) {
      return
    }
    const fileIds = unsentFileIds
    setFailure(null)
    setUnsentFileIds([])
    setDraft({ ...draft, messages: [...draft.messages, { role: "user", text: text.trim(), fileIds, at: new Date().toISOString() }] })
    setPartial("")
    aborted.current = new AbortController()

    const result = await sendCreationDraftMessage({ draftId: draft.id, text, fileIds }, {
      onText: (delta) => setPartial((current) => (current ?? "") + delta),
      onProposal: (update) => setDraft((current) => (current ? { ...current, ...update } : current)),
    }, aborted.current.signal)
    setPartial(null)

    if ("draft" in result) {
      setDraft(result.draft)
      return
    }
    setFailure(result.failure)
    // what was saved before it failed: the message (unless refused), and any proposal change
    const { status, data } = await client.creationDrafts.getCreationDraft({ draftId: draft.id }).catch(() => ({ status: 0, data: null }))
    if (status === 200 && data) {
      setDraft(data)
    }
    if (result.failure === "refused") {
      setUnsentFileIds(fileIds)
    }
  }

  /** The person's edit of the proposal: shown at once, saved shortly after. */
  const editProposal = (proposal: { organizationProposal: OrganizationProposal } | { projectProposal: ProjectProposal }) => {
    if (!draft) {
      return
    }
    setDraft({ ...draft, ...proposal })
    if (saveTimer.current) {
      clearTimeout(saveTimer.current)
    }
    saveTimer.current = setTimeout(() => {
      void client.creationDrafts.updateCreationDraftProposal({ draftId: draft.id, ...proposal }).then(({ status, data }) => {
        if (status === 200) {
          // only what the server worked out: the person may have typed on meanwhile
          setDraft((current) => (current ? { ...current, missing: data.missing } : current))
        } else {
          setFailure("save")
        }
      }, () => setFailure("save"))
    }, SAVE_DELAY_MS)
  }

  const messages: DraftMessage[] = [
    ...(draft?.messages ?? []).map(({ role, text }) => ({ role, text })),
    ...(partial !== null ? [{ role: "assistant" as const, text: partial, streaming: true }] : []),
  ]
  const uploading = files.some(({ status }) => status === "uploading")

  return {
    draft,
    messages,
    files,
    unsentFileIds,
    rejected,
    answering: partial !== null,
    uploading,
    failure,
    addFiles,
    removeFile,
    send,
    editProposal,
  }
}
