import { useCallback, useState } from "react"

const ACCEPTED_EXTENSIONS = [
  "mp3", "m4a", "wav",
  "mp4", "mov",
  "eml", "msg",
  "pdf", "doc", "docx",
  "png", "jpg", "jpeg", "gif", "webp", "heic",
]

const MAX_FILE_BYTES = 500 * 1024 * 1024

/** For a file input's `accept`. */
export const ALVY_FILE_ACCEPT = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",")

const isAccepted = (file: File) =>
  file.size <= MAX_FILE_BYTES && ACCEPTED_EXTENSIONS.includes(file.name.split(".").pop()?.toLowerCase() ?? "")

/** The files waiting to go with the next question, and how many of the last ones added were refused. */
export const useAlvyFiles = () => {
  const [files, setFiles] = useState<File[]>([])
  const [rejected, setRejected] = useState(0)

  const add = useCallback((added: File[]) => {
    const accepted = added.filter(isAccepted)
    setFiles((current) => [...current, ...accepted])
    setRejected(added.length - accepted.length)
  }, [])

  const remove = (index: number) => setFiles((current) => current.filter((_, position) => position !== index))

  const clear = () => {
    setFiles([])
    setRejected(0)
  }

  return { files, rejected, add, remove, clear }
}
