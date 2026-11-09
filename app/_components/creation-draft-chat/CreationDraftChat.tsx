"use client"

import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react"
import { ArrowUp, LoaderCircle, Paperclip, Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import { AlvyFileChips } from "@/app/_components/alvy-composer/AlvyFileChips"
import { ALVY_FILE_ACCEPT } from "@/app/_components/alvy-composer/use-alvy-files"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import type { DraftFailure, DraftFileItem, DraftMessage } from "@/app/_hooks/use-creation-draft"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

type CreationDraftChatProps = {
  messages: DraftMessage[]
  files: DraftFileItem[]
  /** How many uploaded files haven't gone with a message yet: they go with the next one. */
  unsentFiles: number
  /** Files refused when last added (type, size, recording too long). */
  rejected: number
  answering: boolean
  uploading: boolean
  failure: DraftFailure | null
  /** Shown before the first message: what to share and what happens next. */
  intro: string
  onSend: (text: string) => void
  onAddFiles: (files: File[]) => void
  onRemoveFile: (file: DraftFileItem) => void
  className?: string
}

/**
 * The conversation of a creation draft: files dropped or picked go with the next message, the answer is
 * shown as it's written. A message can be files only. Dark-only, like Alvy's chat.
 */
export const CreationDraftChat = ({
  messages,
  files,
  unsentFiles,
  rejected,
  answering,
  uploading,
  failure,
  intro,
  onSend,
  onAddFiles,
  onRemoveFile,
  className = "",
}: CreationDraftChatProps) => {
  const t = useTranslations("creationDraftChat")
  const [text, setText] = useState("")
  const [over, setOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  const lastText = messages.at(-1)?.text
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" })
  }, [messages.length, lastText])

  const canSend = !answering && !uploading && (text.trim().length > 0 || unsentFiles > 0)

  const submit = () => {
    if (!canSend) {
      return
    }
    onSend(text)
    setText("")
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setOver(false)
    onAddFiles([...event.dataTransfer.files])
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className={`relative flex min-h-0 flex-col rounded-2xl border bg-surface-sunken dark:bg-[#0a0a0c] ${over ? "border-accent-line/60" : "border-line dark:border-[#26262c]"} ${className}`}
    >
      {over && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-2xl bg-black/70 text-sm text-accent-fg">
          <Upload aria-hidden size={18} />
          {t("dropHere")}
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && <p className="text-[14px] leading-relaxed text-fg-muted">{intro}</p>}
        {messages.map((message, index) => (
          message.role === "user"
            ? (
              <div key={index} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl bg-surface dark:bg-[#1a1a1e] px-3.5 py-2 text-[14px] whitespace-pre-wrap text-fg">
                  {message.text || <span className="text-fg-muted italic">{t("filesOnly")}</span>}
                </p>
              </div>
            )
            : (
              <div key={index} className="max-w-[95%]">
                {message.text
                  ? <MarkdownPreview className="prose-invert text-[14px]">{message.text}</MarkdownPreview>
                  : message.streaming && (
                    <p role="status" className="flex items-center gap-2 text-[13px] text-fg-muted">
                      <LoaderCircle aria-hidden size={14} className="animate-spin motion-reduce:animate-none" />
                      {t("reading")}
                    </p>
                  )}
              </div>
            )
        ))}
        {failure && failure !== "save" && failure !== "load" && (
          <p role="alert" className="text-[13px] text-red-300">{t(`failure.${failure}`)}</p>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line dark:border-[#26262c] p-3">
        <AlvyFileChips files={files} onRemove={(key) => {
          const file = files.find((item) => item.key === key)
          if (file) {
            onRemoveFile(file)
          }
        }} className="mb-2" />
        {rejected > 0 && <p role="alert" className="mb-1 text-[12.5px] text-red-300">{t("rejected", { count: rejected })}</p>}
        {unsentFiles > 0 && !answering && <p className="mb-1 text-[12.5px] text-fg-muted">{t("sendToStart")}</p>}
        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ALVY_FILE_ACCEPT}
            className="hidden"
            onChange={(event) => {
              onAddFiles([...(event.target.files ?? [])])
              event.target.value = ""
            }}
          />
          <button
            type="button"
            aria-label={t("attach")}
            title={t("attach")}
            onClick={() => fileInputRef.current?.click()}
            className={`flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg-muted hover:bg-surface dark:hover:bg-[#1a1a1e] hover:text-fg ${FOCUS_RING}`}
          >
            <Paperclip aria-hidden size={16} />
          </button>
          <textarea
            value={text}
            rows={1}
            aria-label={t("message")}
            placeholder={t("placeholder")}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            className="block max-h-40 min-h-9 w-full resize-none bg-transparent py-2 text-[14px] leading-[1.45] text-fg outline-none placeholder:text-fg-subtle dark:placeholder:text-[#5c5c66]"
          />
          <button
            type="button"
            aria-label={t("send")}
            disabled={!canSend}
            onClick={submit}
            className={`flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-black disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS_RING}`}
          >
            <ArrowUp aria-hidden size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
