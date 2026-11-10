"use client"

import { useRef, useState, type DragEvent } from "react"
import { CircleAlert, LoaderCircle, Sparkles, Upload, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { SOURCE_FILE_ACCEPT } from "@/app/_lib/issues/issue-sources"
import type { SourceFile } from "./use-source-file"

const ACCEPTED_EXTENSIONS = SOURCE_FILE_ACCEPT.split(",").map((extension) => extension.trim().toLowerCase())

const isAccepted = (file: File) => {
  const extension = file.name.match(/\.[^.]+$/)?.[0]?.toLowerCase()
  return extension !== undefined && ACCEPTED_EXTENSIONS.includes(extension)
}

const ICON_CLASSES = "size-5 shrink-0"

type SourceFilePickerProps = {
  source: SourceFile | null
  onPick: (file: File) => void
  onRemove: () => void
  /** Reads the file again, after the model didn't answer. */
  onRetry: () => void
}

/**
 * "Fill from a call, email or file" in New issue: picks one file from the computer, or takes one dropped on it.
 * The AI reads it to fill in the fields below, and it becomes the issue's first source.
 */
export const SourceFilePicker = ({ source, onPick, onRemove, onRetry }: SourceFilePickerProps) => {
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
      onPick(picked)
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

  if (source) {
    const { phase } = source
    const failed = phase === "failed"
    const busy = phase === "uploading" || phase === "analyzing"
    const Icon = busy ? LoaderCircle : failed ? CircleAlert : Sparkles
    const hint = phase === "failed" ? t(`sourceFailures.${source.failure ?? "failed"}`) : t(`sourcePhases.${phase}`)
    return (
      <div
        className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 ${
          failed
            ? "border-red-300 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/20"
            : "border-black/20 bg-zinc-50 dark:border-line-strong dark:bg-white/5"
        }`}
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {input}
        <Icon
          aria-hidden
          className={`${ICON_CLASSES} ${busy ? "animate-spin motion-reduce:animate-none" : ""} ${failed ? "text-red-700 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-medium text-black dark:text-zinc-50" title={source.file.name}>{source.file.name}</span>
          <span aria-live="polite" className={`text-xs ${failed ? "text-red-700 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
            {hint}
            {failed && source.failure === "unavailable" && (
              <>
                {" "}
                <button type="button" onClick={onRetry} className="cursor-pointer font-medium underline underline-offset-2">
                  {t("retrySource")}
                </button>
              </>
            )}
          </span>
        </span>
        <button
          type="button"
          aria-label={t("removeSource")}
          title={t("removeSource")}
          onClick={onRemove}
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
        <Upload aria-hidden className={`${ICON_CLASSES} text-zinc-500 dark:text-zinc-400`} />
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
