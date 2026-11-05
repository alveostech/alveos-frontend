"use client"

import { FormEvent, useRef, useState } from "react"
import { ArrowUp, Mic, Paperclip, Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { AlvyFileChips } from "@/app/_components/alvy-composer/AlvyFileChips"
import { ALVY_FILE_ACCEPT, type AlvyFile } from "@/app/_components/alvy-composer/use-alvy-files"
import { Button } from "@/app/_components/button/Button"

/** The files going with the next question, from `useAlvyFiles`. */
type AskBarFiles = {
  files: AlvyFile[]
  /** How many of the last files added were refused. */
  rejected: number
  onAdd: (files: File[]) => void
  onRemove: (key: number) => void
}

export type AskBarProps = {
  placeholder?: string
  onAsk?: (question: string) => void
  /** Without it, there's no attaching files. */
  attachments?: AskBarFiles
}

/** A pill-shaped prompt for the assistant, with attachments, dictation and send. Dark-only for now. */
export const AskBar = ({ placeholder, onAsk, attachments }: AskBarProps) => {
  const t = useTranslations("askBar")
  const tComposer = useTranslations("alvyComposer")
  const [question, setQuestion] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const files = attachments?.files ?? []
  const uploading = files.some((file) => file.status === "uploading")
  const failed = files.filter((file) => file.status === "failed").length
  const canSend = question.trim().length > 0 && !uploading

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSend) {
      return
    }
    onAsk?.(question.trim())
    setQuestion("")
  }

  return (
    <div className="flex flex-col gap-2">
      {attachments && (
        <>
          <AlvyFileChips files={files} onRemove={attachments.onRemove} />
          {uploading && <p role="status" className="px-2 text-[12.5px] text-[#a1a1aa]">{tComposer("uploading")}</p>}
          {failed > 0 && <p role="alert" className="px-2 text-[12.5px] text-red-300">{tComposer("uploadFailed", { count: failed })}</p>}
          {attachments.rejected > 0 && <p role="alert" className="px-2 text-[12.5px] text-red-300">{tComposer("rejected", { count: attachments.rejected })}</p>}
        </>
      )}
      <form
        onSubmit={handleSubmit}
        className="flex h-14 shrink-0 items-center gap-2.5 rounded-full bg-[#1f1f22] pr-2.5 pl-[18px] text-[14.5px] focus-within:ring-2 focus-within:ring-[#f6e04a]/40"
      >
        <Sparkles size={18} strokeWidth={1.8} className="shrink-0 text-[#E3B400]" aria-hidden />
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={placeholder ?? t("placeholder")}
          aria-label={placeholder ?? t("placeholder")}
          className="min-w-0 flex-1 bg-transparent text-[#e4e4e7] outline-none placeholder:text-[#a1a1aa]"
        />
        <Mic size={18} strokeWidth={1.8} className="shrink-0 text-[#a1a1aa]" aria-hidden />
        {attachments && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              accept={ALVY_FILE_ACCEPT}
              onChange={(event) => {
                attachments.onAdd([...(event.target.files ?? [])])
                event.target.value = ""
              }}
            />
            <Button
              variant="outline"
              size="md"
              square
              pill
              icon={Paperclip}
              aria-label={t("attach")}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 border-transparent! text-[#a1a1aa]! hover:text-[#d4d4d8]!"
            />
          </>
        )}
        {canSend && (
          <Button type="submit" variant="accent" size="sm" pill aria-label={t("send")} className="size-7! shrink-0 p-0!">
            <ArrowUp size={18} aria-hidden />
          </Button>
        )}
      </form>
    </div>
  )
}
