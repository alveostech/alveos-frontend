"use client"

import { AudioLines, CircleAlert, FileText, LoaderCircle, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { isRecordingFile } from "@/app/_lib/recordings/recordings"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

/** A file being uploaded or uploaded: Alvy's, or a creation draft's. */
type FileChip = { key: number, name: string, status: "uploading" | "ready" | "failed" }

type AlvyFileChipsProps = {
  files: FileChip[]
  onRemove: (key: number) => void
  className?: string
}

/** The files waiting to go with the next question to Alvy (or the next message of a creation draft), each with its upload state and a remove button. Dark-only. */
export const AlvyFileChips = ({ files, onRemove, className = "" }: AlvyFileChipsProps) => {
  const t = useTranslations("alvyComposer")

  if (files.length === 0) {
    return null
  }

  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {files.map((file) => {
        const ReadyIcon = isRecordingFile(file) ? AudioLines : FileText
        return (
          <li
            key={file.key}
            className={`flex h-9 max-w-60 items-center gap-2 rounded-lg border bg-surface-sunken pr-1 pl-2.5 text-[12.5px] text-fg-soft ${
              file.status === "failed" ? "border-red-400/50" : "border-line dark:border-[#2a2a30]"
            }`}
          >
            {file.status === "uploading" && <LoaderCircle aria-hidden size={14} className="shrink-0 animate-spin text-fg-muted motion-reduce:animate-none" />}
            {file.status === "ready" && <ReadyIcon aria-hidden size={14} className="shrink-0 text-accent-fg" />}
            {file.status === "failed" && <CircleAlert aria-hidden size={14} className="shrink-0 text-red-700 dark:text-red-300" />}
            <span className="truncate">{file.name}</span>
            {file.status !== "ready" && <span className="sr-only">{t(file.status === "uploading" ? "fileUploading" : "fileFailed")}</span>}
            <button
              type="button"
              aria-label={t("removeFile", { name: file.name })}
              onClick={() => onRemove(file.key)}
              className={`flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-fg/10 dark:hover:bg-white/10 ${FOCUS_RING}`}
            >
              <X aria-hidden size={14} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
