import { useCallback, useRef, useState } from "react"
import { type AssistantFile, uploadAssistantFile } from "@/app/_lib/assistant/assistant-files"
import { isAssistantRecording } from "@/app/_lib/assistant/file-kind"
import { useSession } from "@/app/_providers/session-provider"

// what the API reads: documents as text, images as images
const DOCUMENT_EXTENSIONS = ["pdf", "docx", "txt", "md"]
const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp"]
// what it doesn't take yet: these stay in this browser, and Alvy can't read them
const LOCAL_EXTENSIONS = ["mp3", "m4a", "wav", "mp4", "mov", "eml", "msg"]
const ACCEPTED_EXTENSIONS = [...DOCUMENT_EXTENSIONS, ...IMAGE_EXTENSIONS, ...LOCAL_EXTENSIONS]

// as the API's MAX_ASSISTANT_FILE_SIZE and MAX_ASSISTANT_IMAGE_SIZE
const MAX_FILE_BYTES = 25 * 1024 * 1024
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_LOCAL_BYTES = 500 * 1024 * 1024

/** For a file input's `accept`. */
export const ALVY_FILE_ACCEPT = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",")

const extensionOf = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? ""

const isLocal = (file: File) => LOCAL_EXTENSIONS.includes(extensionOf(file))

const maxBytesOf = (file: File) => {
  if (isLocal(file)) {
    return MAX_LOCAL_BYTES
  }
  return IMAGE_EXTENSIONS.includes(extensionOf(file)) ? MAX_IMAGE_BYTES : MAX_FILE_BYTES
}

const isAccepted = (file: File) => ACCEPTED_EXTENSIONS.includes(extensionOf(file)) && file.size <= maxBytesOf(file)

/** A file added to the composer, uploaded as soon as it's added if the API takes it; `file` once it can go with a question. */
export type AlvyFile = { key: number, name: string } & (
  | { status: "uploading" }
  | { status: "ready", file: AssistantFile }
  | { status: "failed" }
)

/**
 * The files waiting to go with the next question, uploaded as they're added when the API takes them, and
 * how many of the last ones added were refused. `ready` are the ones to send; nothing should be sent
 * while `uploading`.
 */
export const useAlvyFiles = () => {
  const { activeOrganizationId } = useSession()
  const [files, setFiles] = useState<AlvyFile[]>([])
  const [rejected, setRejected] = useState(0)
  const nextKey = useRef(1)

  const add = useCallback((added: File[]) => {
    const accepted = added.filter(isAccepted)
    setRejected(added.length - accepted.length)
    if (activeOrganizationId === null) {
      return
    }
    for (const file of accepted) {
      const key = nextKey.current++
      if (isLocal(file)) {
        // Not revoked once sent: the history can play the recording again until the page reloads.
        const url = isAssistantRecording(file.name) ? URL.createObjectURL(file) : undefined
        setFiles((current) => [...current, { key, name: file.name, status: "ready", file: { name: file.name, size: file.size, url } }])
        continue
      }
      setFiles((current) => [...current, { key, name: file.name, status: "uploading" }])
      void uploadAssistantFile(activeOrganizationId, file).then((uploaded) =>
        // gone if removed meanwhile
        setFiles((current) => current.map((item) => item.key !== key
          ? item
          : uploaded ? { key, name: file.name, status: "ready", file: uploaded } : { key, name: file.name, status: "failed" })))
    }
  }, [activeOrganizationId])

  const remove = (key: number) => {
    const removed = files.find((item) => item.key === key)
    if (removed?.status === "ready" && removed.file.url) {
      URL.revokeObjectURL(removed.file.url)
    }
    setFiles((current) => current.filter((item) => item.key !== key))
  }

  const clear = () => {
    setFiles([])
    setRejected(0)
  }

  const ready = files.flatMap((item) => (item.status === "ready" ? [item.file] : []))
  const uploading = files.some((item) => item.status === "uploading")

  return { files, ready, uploading, rejected, add, remove, clear }
}
