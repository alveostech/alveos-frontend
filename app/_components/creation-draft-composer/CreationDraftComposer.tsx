"use client"

import { useLayoutEffect, useRef, type KeyboardEvent } from "react"
import { ArrowUp, Paperclip } from "lucide-react"
import { useTranslations } from "next-intl"
import { AlvyFileChips } from "@/app/_components/alvy-composer/AlvyFileChips"
import type { DraftFileItem } from "@/app/_hooks/use-creation-draft"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

const PILL = `inline-flex h-[30px] shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-full border border-line dark:border-[#2a2a30] bg-surface-sunken px-[11px] text-[12.5px] text-fg-soft transition-colors duration-150 hover:bg-surface dark:hover:bg-[#1a1a1e] ${FOCUS_RING}`

/** Longest message the API takes. */
const MAX_MESSAGE_LENGTH = 10000

type CreationDraftComposerProps = {
  text: string
  onTextChange: (text: string) => void
  /** Enter (without Shift) or the send button, when `canSend`. */
  onSubmit: () => void
  canSend: boolean
  /** Opens the file picker: the chat owns it, so that its suggestions can open it too. */
  onAttach: () => void
  files: DraftFileItem[]
  onRemoveFile: (file: DraftFileItem) => void
  /** Notes under the text: files refused, files waiting to be sent. */
  notices?: { text: string, alert?: boolean }[]
  placeholder: string
  autoFocus?: boolean
  /** In a modal: a smaller box, two lines high to start. */
  compact?: boolean
}

/**
 * What to tell the model while creating from files: framed like Alvy's composer, a text box that grows with
 * the text (Enter sends, Shift+Enter goes to a new line), the files going with the message, and send. Dark-only.
 */
export const CreationDraftComposer = ({
  text, onTextChange, onSubmit, canSend, onAttach, files, onRemoveFile, notices = [], placeholder, autoFocus = false, compact = false,
}: CreationDraftComposerProps) => {
  const t = useTranslations("creationDraftChat")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Grows with the text, up to the height in its classes.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = "auto"
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }, [text])

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (canSend) {
        onSubmit()
      }
    }
  }

  return (
    <div className="w-full rounded-[22px] border border-[rgba(245,211,59,.18)] bg-linear-to-b from-[rgba(245,211,59,.10)] to-[rgba(245,211,59,.03)] p-1.5">
      <div className={`border border-line dark:border-[#26262c] bg-surface-sunken dark:bg-[#0a0a0c] focus-within:border-accent-line/40 ${compact ? "rounded-[14px] px-3 pt-3 pb-2.5" : "rounded-[17px] px-3.5 pt-3.5 pb-3"}`}>
        <AlvyFileChips
          files={files}
          onRemove={(key) => {
            const file = files.find((item) => item.key === key)
            if (file) {
              onRemoveFile(file)
            }
          }}
          className="mb-3"
        />

        <textarea
          ref={textareaRef}
          rows={compact ? 2 : 3}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          autoFocus={autoFocus}
          // a message, not a credential: no password manager icons or suggestions on it
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          aria-label={t("message")}
          placeholder={placeholder}
          onChange={(event) => onTextChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className={`block w-full resize-none bg-transparent leading-[1.5] text-fg outline-none placeholder:text-fg-subtle dark:placeholder:text-[#5c5c66] ${
            compact ? "max-h-48 text-[14px]" : "max-h-72 text-[15px]"
          }`}
        />

        {notices.map((notice) => (
          <p key={notice.text} role={notice.alert ? "alert" : undefined} className={`mt-1 text-[12.5px] ${notice.alert ? "text-red-700 dark:text-red-300" : "text-fg-muted"}`}>
            {notice.text}
          </p>
        ))}

        <div className="mt-2 flex items-center gap-2">
          <button type="button" onClick={onAttach} className={PILL}>
            <Paperclip aria-hidden size={14} />
            {t("attach")}
          </button>
          <span className="hidden min-w-0 truncate text-[12px] text-fg-subtle sm:block">{t("newLineHint")}</span>
          <button
            type="button"
            aria-label={t("send")}
            disabled={!canSend}
            onClick={onSubmit}
            className={`ml-auto flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-black transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0c] ${FOCUS_RING}`}
          >
            <ArrowUp aria-hidden size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
