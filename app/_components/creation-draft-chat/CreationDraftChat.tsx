"use client"

import { useEffect, useRef, useState, type DragEvent } from "react"
import { Upload, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { ALVY_FILE_ACCEPT } from "@/app/_components/alvy-composer/use-alvy-files"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { CreationDraftComposer } from "@/app/_components/creation-draft-composer/CreationDraftComposer"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import type { DraftFailure, DraftFileItem, DraftMessage } from "@/app/_hooks/use-creation-draft"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

/** A way to start, under the composer: it writes `fill` in the text box, or opens the file picker. */
export type CreationDraftSuggestion = { key: string, label: string, icon: LucideIcon } & ({ fill: string } | { attach: true })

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
  /** The welcome before the first message: what this is, and what to share. */
  heading: string
  intro: string
  suggestions?: CreationDraftSuggestion[]
  onSend: (text: string) => void
  onAddFiles: (files: File[]) => void
  onRemoveFile: (file: DraftFileItem) => void
  /** In a modal: a smaller welcome and composer. */
  compact?: boolean
  className?: string
}

/**
 * The conversation of a creation draft, like Alvy's: a welcome with the sphere, the composer and ways to start
 * until the first message, then the conversation with the composer below it. Files dropped anywhere on it or
 * picked go with the next message; a message can be files only. Dark-only.
 */
export const CreationDraftChat = ({
  messages,
  files,
  unsentFiles,
  rejected,
  answering,
  uploading,
  failure,
  heading,
  intro,
  suggestions = [],
  onSend,
  onAddFiles,
  onRemoveFile,
  compact = false,
  className = "",
}: CreationDraftChatProps) => {
  const t = useTranslations("creationDraftChat")
  const [text, setText] = useState("")
  const [over, setOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const started = messages.length > 0

  const lastText = messages.at(-1)?.text
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" })
  }, [messages.length, lastText])

  const canSend = !answering && !uploading && (text.trim().length > 0 || unsentFiles > 0)

  const submit = () => {
    if (canSend) {
      onSend(text)
      setText("")
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setOver(false)
    onAddFiles([...event.dataTransfer.files])
  }

  const notices = [
    ...(rejected > 0 ? [{ text: t("rejected", { count: rejected }), alert: true }] : []),
    ...(unsentFiles > 0 && !answering ? [{ text: t("sendToStart") }] : []),
  ]

  const failureMessage = failure && failure !== "save" && failure !== "load" && (
    <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">{t(`failure.${failure}`)}</p>
  )

  const composer = (
    <CreationDraftComposer
      text={text}
      onTextChange={setText}
      onSubmit={submit}
      canSend={canSend}
      onAttach={() => fileInputRef.current?.click()}
      files={files}
      onRemoveFile={onRemoveFile}
      notices={notices}
      placeholder={started ? t("replyPlaceholder") : t("placeholder")}
      autoFocus
      compact={compact}
    />
  )

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={(event) => {
        // leaving for one of its own children isn't leaving
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOver(false)
        }
      }}
      onDrop={handleDrop}
      className={`relative flex min-h-0 flex-col text-fg ${className}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        accept={ALVY_FILE_ACCEPT}
        onChange={(event) => {
          onAddFiles([...(event.target.files ?? [])])
          event.target.value = ""
        }}
      />

      {over && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-2xl border-2 border-accent-line bg-white/80 dark:bg-black/70 text-base font-semibold backdrop-blur-[5px]">
          <Upload aria-hidden size={18} className="text-accent-fg" />
          {t("dropHere")}
        </div>
      )}

      {started
        ? (
          <>
            <div className={`min-h-0 flex-1 overflow-y-auto ${compact ? "pb-4" : "px-6 py-6"}`}>
              <ol className="mx-auto flex w-full max-w-3xl flex-col gap-6" aria-live="polite">
                {messages.map((message, index) => (
                  <li key={index} className="flex flex-col">
                    {message.role === "user"
                      ? (
                        <p className="max-w-[85%] self-end rounded-2xl bg-surface-2 dark:bg-[#1f1f22] px-4 py-2.5 text-[14px] whitespace-pre-wrap">
                          <span className="sr-only">{t("you")}</span>
                          {message.text || <span className="text-fg-muted italic">{t("filesOnly")}</span>}
                        </p>
                      )
                      : (
                        <div className="flex w-full gap-1">
                          <div aria-hidden className="-mt-0.5 shrink-0">
                            <AlvyOrb size={36} state={message.streaming ? "thinking" : "still"} />
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <p className="flex h-8 items-center text-[13px] font-semibold text-accent-fg dark:text-[#E3B400]">{t("alvy")}</p>
                            {message.text
                              ? <MarkdownPreview className="text-[14px] dark:prose-invert prose-a:text-accent-fg dark:prose-a:text-[#E3B400]">{message.text}</MarkdownPreview>
                              : message.streaming && <p role="status" className="text-[13px] text-fg-muted">{t("reading")}</p>}
                          </div>
                        </div>
                      )}
                  </li>
                ))}
              </ol>
              <div className="mx-auto mt-4 w-full max-w-3xl">{failureMessage}</div>
              <div ref={endRef} />
            </div>
            <div className={`mx-auto w-full max-w-[788px] shrink-0 ${compact ? "" : "px-6 pb-4"}`}>{composer}</div>
          </>
        )
        : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className={`flex min-h-full flex-col items-center justify-center ${compact ? "py-2" : "px-6 py-6"}`}>
              <div aria-hidden className={compact ? "-my-4" : "-mt-[30px] -mb-[30px]"}>
                <AlvyOrb size={compact ? 120 : 200} />
              </div>
              <h2 className={`mt-2 text-center leading-tight font-bold tracking-[-0.03em] ${compact ? "text-[22px]" : "text-[34px]"}`}>{heading}</h2>
              <p className={`mt-2.5 max-w-[620px] text-center text-fg-muted ${compact ? "text-[13.5px]" : "text-[15px]"}`}>{intro}</p>

              <div className={`w-full max-w-[740px] ${compact ? "mt-5" : "mt-[26px]"}`}>{composer}</div>
              <div className="mt-3 w-full max-w-[740px]">{failureMessage}</div>

              {suggestions.length > 0 && (
                <>
                  <p className="mt-4 text-[12.5px] text-fg-subtle">{t("waysToStart")}</p>
                  <div className="mt-2.5 flex max-w-[780px] flex-wrap justify-center gap-2.5">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion.key}
                        type="button"
                        onClick={() => ("attach" in suggestion ? fileInputRef.current?.click() : setText(suggestion.fill))}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface dark:bg-[#161618] px-[15px] py-[9px] text-[13.5px] font-medium transition-colors duration-150 hover:bg-surface-2 dark:hover:bg-[#222226] ${FOCUS_RING}`}
                      >
                        <suggestion.icon aria-hidden size={15} className="shrink-0 text-accent-fg" />
                        {suggestion.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
    </div>
  )
}
