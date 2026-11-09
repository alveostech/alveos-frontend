"use client"

import { useState, type DragEvent } from "react"
import { Paperclip, Upload, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

type FileDropZoneProps = {
  id: string
  files: File[]
  onAdd: (files: File[]) => void
  onRemove: (index: number) => void
}

/** Drop files or browse for them, several at once; the picked files are listed below. */
export const FileDropZone = ({ id, files, onAdd, onRemove }: FileDropZoneProps) => {
  const t = useTranslations("fileDropZone")
  const [over, setOver] = useState(false)

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setOver(false)
    onAdd([...event.dataTransfer.files])
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={handleDrop}
        className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-4 text-sm text-zinc-500 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black dark:text-zinc-400 dark:has-focus-visible:outline-zinc-50 ${
          over
            ? "border-black bg-black/5 dark:border-zinc-50 dark:bg-white/10"
            : "border-black/20 hover:bg-black/3 dark:border-line-strong dark:hover:bg-white/5"
        }`}
      >
        <Upload aria-hidden className="size-4 shrink-0" strokeWidth={2} />
        <span>
          {t.rich("prompt", {
            browse: (chunks) => <span className="font-medium text-black underline dark:text-zinc-50">{chunks}</span>,
          })}
        </span>
        <input
          id={id}
          type="file"
          multiple
          className="sr-only"
          onChange={(event) => {
            onAdd([...(event.target.files ?? [])])
            // Lets the same file be picked again after removing it.
            event.target.value = ""
          }}
        />
      </label>
      {files.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center gap-2 rounded-lg border border-black/8 py-1 pr-1 pl-3 text-sm text-black dark:border-white/[.145] dark:text-zinc-50"
            >
              <Paperclip aria-hidden className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" strokeWidth={2} />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <Button
                variant="ghost"
                size="sm"
                square
                icon={X}
                aria-label={t("remove", { name: file.name })}
                title={t("remove", { name: file.name })}
                onClick={() => onRemove(index)}
                className="size-7!"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
