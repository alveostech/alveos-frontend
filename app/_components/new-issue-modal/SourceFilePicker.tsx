"use client"

import { useRef, useState, type DragEvent } from "react"
import { FileText, Upload, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { SOURCE_FILE_ACCEPT } from "@/app/_lib/issues/issue-sources"

const ACCEPTED_EXTENSIONS = SOURCE_FILE_ACCEPT.split(",").map((extension) => extension.trim().toLowerCase())

const isAccepted = (file: File) => {
  const extension = file.name.match(/\.[^.]+$/)?.[0]?.toLowerCase()
  return extension !== undefined && ACCEPTED_EXTENSIONS.includes(extension)
}

type SourceFilePickerProps = {
  file: File | null
  onChange: (file: File | null) => void
}

/**
 * "Fill from a call, email or file" in New issue: picks one file from the computer, or takes one dropped
 * on it. The file becomes the issue's first source once the issue is created.
 * TODO: the AI filling the fields below from the file, once the API reviews a file before the issue exists.
 */
export const SourceFilePicker = ({ file, onChange }: SourceFilePickerProps) => {
  const t = useTranslations("newIssueModal.form")
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [refused, setRefused] = useState(false)

  const pick = (picked: File | undefined) => {
    if (!picked) {
      return
    }
    const accepted = isAccepted(picked)
    setRefused(!accepted)
    if (accepted) {
      onChange(picked)
    }
  }

  const onDragOver = (event: DragEvent) => {
    if (event.dataTransfer.types.includes("Files")) {
      event.preventDefault()
      setDragging(true)
    }
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    pick(event.dataTransfer.files[0])
  }

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={SOURCE_FILE_ACCEPT}
      hidden
      onChange={(event) => {
        pick(event.target.files?.[0])
        // lets the same file be picked again
        event.target.value = ""
      }}
    />
  )

  if (file) {
    return (
      <div
        className="flex items-center gap-3 rounded-lg border border-black/20 bg-zinc-50 px-3.5 py-3 dark:border-line-strong dark:bg-white/5"
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {input}
        <FileText aria-hidden className="size-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-medium text-black dark:text-zinc-50" title={file.name}>{file.name}</span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("sourcePickedHint")}</span>
        </span>
        <button
          type="button"
          aria-label={t("removeSource")}
          title={t("removeSource")}
          onClick={() => onChange(null)}
          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-black/5 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      {input}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
          dragging
            ? "border-black bg-black/5 dark:border-zinc-50 dark:bg-white/10"
            : "border-black/20 bg-zinc-50 hover:bg-black/5 dark:border-line-strong dark:bg-white/5 dark:hover:bg-white/10"
        }`}
      >
        <Upload aria-hidden className="size-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-black dark:text-zinc-50">{t("fillFromSource")}</span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("fillFromSourceHint")}</span>
        </span>
      </button>
      {refused && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">{t("sourceRefused")}</p>
      )}
    </div>
  )
}
