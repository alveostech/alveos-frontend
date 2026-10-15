"use client"

import { useState, type DragEvent } from "react"
import { Paperclip, Upload, X } from "lucide-react"
import { useTranslations } from "next-intl"

type FileDropZoneProps = {
  id: string
  files: File[]
  onAdd: (files: File[]) => void
  onRemove: (index: number) => void
}

/** Drop files or browse for them, several at once; the picked files are listed below. Always light. */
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
        className={`flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed px-4 text-[13px] text-[#3D504E] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0B6670] ${
          over ? "border-[#0B6670] bg-[#E6F4F2]" : "border-[#B5C4C2] hover:bg-[#FAFCFC]"
        }`}
      >
        <Upload aria-hidden className="size-4 shrink-0" strokeWidth={2} />
        <span>
          {t.rich("prompt", { browse: (chunks) => <span className="text-[#0B6670] underline">{chunks}</span> })}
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
              className="flex items-center gap-2 rounded-lg border border-[#DCE4E3] py-1 pr-1 pl-3 text-[13px] text-[#12201F]"
            >
              <Paperclip aria-hidden className="size-3.5 shrink-0 text-[#4F6260]" strokeWidth={2} />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <button
                type="button"
                aria-label={t("remove", { name: file.name })}
                title={t("remove", { name: file.name })}
                onClick={() => onRemove(index)}
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-[#3D504E] hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
              >
                <X aria-hidden className="size-3.5" strokeWidth={2} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
