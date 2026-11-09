import { useCallback, useRef, useState } from "react"
import { type AssistantFile, uploadAssistantFile } from "@/app/_lib/assistant/assistant-files"
import { RECORDING_EXTENSIONS, checkRecording, isRecordingFile } from "@/app/_lib/recordings/recordings"
import { useSession } from "@/app/_providers/session-provider"

// what the API reads: documents as text, images as images, recordings as their transcripts
const DOCUMENT_EXTENSIONS = ["pdf", "docx", "txt", "md"]
const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp"]
const ACCEPTED_EXTENSIONS = [...DOCUMENT_EXTENSIONS, ...IMAGE_EXTENSIONS, ...RECORDING_EXTENSIONS]

// as the API's MAX_ASSISTANT_FILE_SIZE and MAX_ASSISTANT_IMAGE_SIZE; recordings are checked by checkRecording
const MAX_FILE_BYTES = 25 * 1024 * 1024
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** For a file input's `accept`. */
export const ALVY_FILE_ACCEPT = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",")

const extensionOf = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? ""

const maxBytesOf = (file: File) => (IMAGE_EXTENSIONS.includes(extensionOf(file)) ? MAX_IMAGE_BYTES : MAX_FILE_BYTES)

/** A document or image the API takes; recordings have their own check. The same files go into a creation draft. */
export const isAcceptedAlvyFile = (file: File) => ACCEPTED_EXTENSIONS.includes(extensionOf(file)) && (isRecordingFile(file) || file.size <= maxBytesOf(file))

/**
 * A file added to the composer, uploaded as soon as it's added; `file` once it can go with a question.
 * A recording can go once uploaded: it's transcribed in the background, and the activity panel follows it.
 */
export type AlvyFile = { key: number, name: string } & (
  | { status: "uploading" }
  | { status: "ready", file: AssistantFile }
  | { status: "failed" }
)

/**
 * The files waiting to go with the next question, uploaded as they're added, and how many of the last
 * ones added were refused. `ready` are the ones to send; nothing should be sent while `uploading`.
 */
export const useAlvyFiles = () => {
  const { activeOrganizationId } = useSession()
  const [files, setFiles] = useState<AlvyFile[]>([])
  const [rejected, setRejected] = useState(0)
  const nextKey = useRef(1)

  const add = useCallback(async(added: File[]) => {
    const accepted = added.filter(isAcceptedAlvyFile)
    if (activeOrganizationId === null) {
      setRejected(added.length - accepted.length)
      return
    }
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
      void uploadAssistantFile(activeOrganizationId, file, durationSeconds).then((uploaded) =>
        // gone if removed meanwhile
        setFiles((current) => current.map((item) => item.key !== key
          ? item
          : uploaded ? { key, name: file.name, status: "ready", file: uploaded } : { key, name: file.name, status: "failed" })))
    }
  }, [activeOrganizationId])

  const remove = (key: number) => setFiles((current) => current.filter((item) => item.key !== key))

  const clear = () => {
    setFiles([])
    setRejected(0)
  }

  const ready = files.flatMap((item) => (item.status === "ready" ? [item.file] : []))
  const uploading = files.some((item) => item.status === "uploading")

  return { files, ready, uploading, rejected, add, remove, clear }
}
