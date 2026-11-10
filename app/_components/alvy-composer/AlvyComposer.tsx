"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { ArrowUp, AtSign, ChevronDown, Mic, Paperclip, Square, Users, Zap } from "lucide-react"
import { useTranslations } from "next-intl"
import { SwitchButton } from "@/app/_components/input/Switch"
import { Menu } from "@/app/_components/menu/Menu"
import type { AssistantMention } from "@/app/_lib/assistant/assistant-mentions"
import { AlvyFileChips } from "./AlvyFileChips"
import { AlvyMentionList, mentionOptionId } from "./AlvyMentionList"
import { ALVY_FILE_ACCEPT, type AlvyFile } from "./use-alvy-files"
import { useAutoCreateTickets } from "./use-auto-create-tickets"
import { useMentionSearch } from "./use-mention-search"

/** A department the person works in, to pick for Alvy. */
export type AlvyDepartment = { id: number, name: string }

/**
 * The mention being picked: from the Mention button (its own search field), or typed after "@" in the
 * question, from `start` (the "@") to the caret.
 */
type MentionDraft = { source: "button", query: string } | { source: "typed", query: string, start: number }

// "@" at the start or after a space, then what's typed so far (no space)
const TYPED_MENTION = /(^|\s)@([^\s@]{0,40})$/

/** The mention typed right before the caret, if any. */
const typedMentionAt = (text: string, caret: number) => {
  const match = TYPED_MENTION.exec(text.slice(0, caret))
  const query = match?.[2]
  return query === undefined ? null : { query, start: caret - query.length - 1 }
}

type AlvyComposerProps = {
  onSend: (question: string) => void
  /** Uploaded as they're added: there's no sending while one is still uploading. */
  files: AlvyFile[]
  /** How many of the last files added were refused. */
  rejected: number
  onAddFiles: (files: File[]) => void
  onRemoveFile: (key: number) => void
  /** Stops the answer Alvy is writing: while it's given, Stop takes the place of Send, and nothing else is sent. */
  onStop?: () => void
  /** The person's departments in the organization; the picker hides without any. */
  departments: AlvyDepartment[]
  /** The one Alvy works in: the default for the tickets it proposes. */
  department: AlvyDepartment | null
  onDepartmentChange: (departmentId: number) => void
  autoFocus?: boolean
  /** What the question starts with, e.g. a mention of the page's project: read once, when it mounts. */
  initialQuestion?: string
  /**
   * For a narrow box (Alvy's side panel): just the question, attach (icon only), dictation and send. Mentions
   * are still typed after "@"; the department and auto-created tickets stay as last picked on the Alvy page.
   */
  compact?: boolean
}

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

const PILL = `inline-flex h-[30px] shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-full border border-line dark:border-[#2a2a30] bg-surface-sunken px-[11px] text-[12.5px] text-fg-soft transition-colors duration-150 hover:bg-surface dark:hover:bg-[#1a1a1e] ${FOCUS_RING}`

// The same pill on a `Button`, which brings its own classes.
const PILL_BUTTON = `h-[30px]! shrink-0 gap-1.5! whitespace-nowrap border-line! dark:border-[#2a2a30]! bg-surface-sunken! px-[11px]! text-[12.5px]! font-normal! text-fg-soft! hover:bg-surface! dark:hover:bg-[#1a1a1e]! [&_svg]:size-3.5 ${FOCUS_RING}`

/** Longest question the API takes. */
const MAX_QUESTION_LENGTH = 2000

/**
 * What to ask Alvy: a framed text box with attachments, mentions (from the button, or typed after "@"), the
 * department and send. Dark-only.
 */
export const AlvyComposer = ({
  onSend, files, rejected, onAddFiles, onRemoveFile, onStop, departments, department, onDepartmentChange, autoFocus = false,
  initialQuestion = "",
  compact = false,
}: AlvyComposerProps) => {
  const t = useTranslations("alvyComposer")
  const tMentions = useTranslations("alvyMentions")
  const tAskBar = useTranslations("askBar")
  const { enabled: autoCreate, change: changeAutoCreate } = useAutoCreateTickets()
  const [question, setQuestion] = useState(initialQuestion)
  const [mention, setMention] = useState<MentionDraft | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const { mentions, searching } = useMentionSearch(mention?.query ?? null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const mentionBoxRef = useRef<HTMLDivElement>(null)
  const autoCreateLabelId = useId()
  const mentionListId = useId()
  const departmentMenuId = useId()
  const uploading = files.some((file) => file.status === "uploading")
  const failed = files.filter((file) => file.status === "failed").length
  const readyFiles = files.filter((file) => file.status === "ready")
  // A file alone can go, without a question: it's sent with one asking Alvy to analyze it.
  const canSend = (question.trim().length > 0 || readyFiles.length > 0) && !uploading && !onStop

  // Grows with the text, up to the height in its classes.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = "auto"
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }, [question])

  const send = () => {
    if (canSend) {
      onSend(question.trim() || t("analyzeFiles", { count: readyFiles.length, name: readyFiles[0]?.name ?? "" }))
      setQuestion("")
    }
  }

  // From the button, it closes on a click anywhere else.
  useEffect(() => {
    if (mention?.source !== "button") {
      return
    }
    const close = (event: MouseEvent) => {
      if (!mentionBoxRef.current?.contains(event.target as Node)) {
        setMention(null)
      }
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [mention?.source])

  /** Puts `@ref ` in the question: over what was typed after "@", or at the caret. The caret goes after it. */
  const pick = (picked: AssistantMention) => {
    const textarea = textareaRef.current
    const inserted = `@${picked.ref} `
    let next: string
    let caret: number
    if (mention?.source === "typed") {
      next = question.slice(0, mention.start) + inserted + question.slice(mention.start + 1 + mention.query.length)
      caret = mention.start + inserted.length
    } else {
      const at = textarea?.selectionStart ?? question.length
      const before = question.slice(0, at)
      const separator = before && !before.endsWith(" ") ? " " : ""
      next = before + separator + inserted + question.slice(at)
      caret = before.length + separator.length + inserted.length
    }
    setQuestion(next)
    setMention(null)
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(caret, caret)
    })
  }

  /** The arrow keys, Enter (or Tab) and Escape drive the open mention list; `true` when they did. */
  const handleMentionKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!mention) {
      return false
    }
    if (event.key === "Escape") {
      setMention(null)
      return true
    }
    if (mentions.length === 0) {
      return false
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1
      setActiveIndex((current) => (current + step + mentions.length) % mentions.length)
      return true
    }
    const active = mentions[Math.min(activeIndex, mentions.length - 1)]
    if ((event.key === "Enter" || event.key === "Tab") && !event.nativeEvent.isComposing && active) {
      pick(active)
      return true
    }
    return false
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (handleMentionKey(event)) {
      event.preventDefault()
      return
    }
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  const changeQuestion = (text: string, caret: number) => {
    setQuestion(text)
    const typed = typedMentionAt(text, caret)
    if (typed) {
      setMention({ source: "typed", ...typed })
      setActiveIndex(0)
    } else if (mention?.source === "typed") {
      setMention(null)
    }
  }

  const listOpen = mention !== null

  return (
    <div className={compact ? "w-full" : "w-full rounded-[22px] border border-[rgba(245,211,59,.18)] bg-linear-to-b from-[rgba(245,211,59,.10)] to-[rgba(245,211,59,.03)] p-1.5"}>
      <div className={`items-center justify-between gap-3 px-3 pt-1.5 pb-2 text-[12.5px] ${compact ? "hidden" : "flex"}`}>
        <span className="flex min-w-0 items-center gap-1.5 text-accent-fg dark:text-[#e9d27a]">
          <Zap aria-hidden size={13} className="shrink-0" />
          <span className="truncate">{t("permissions")}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-fg-soft">
          <span id={autoCreateLabelId}>{t("autoCreate")}</span>
          <SwitchButton tone="alvy" size="sm" checked={autoCreate} onChange={changeAutoCreate} labelledBy={autoCreateLabelId} />
        </span>
      </div>

      <div
        ref={mentionBoxRef}
        data-composer-box
        className={`relative border border-line dark:border-[#26262c] bg-surface-sunken dark:bg-[#0a0a0c] focus-within:border-accent-line/40 ${compact ? "rounded-[14px] px-3 pt-3 pb-2.5" : "rounded-[17px] px-3.5 pt-3.5 pb-3"}`}
      >
        {listOpen && (
          <div className="absolute right-0 bottom-full left-0 z-20 mb-2 overflow-hidden rounded-xl border border-line dark:border-[#2a2a30] bg-surface-sunken dark:bg-[#141416] shadow-[0_12px_32px_rgb(0_0_0/0.5)] sm:right-auto sm:w-96">
            {mention.source === "button" && (
              // the composer's fields are dark-only, like its textarea
              <input
                autoFocus
                type="text"
                autoComplete="off"
                data-1p-ignore
                data-lpignore="true"
                role="combobox"
                aria-expanded
                aria-controls={mentionListId}
                aria-activedescendant={mentions.length > 0 ? mentionOptionId(mentionListId, activeIndex) : undefined}
                aria-label={tMentions("search")}
                placeholder={tMentions("search")}
                value={mention.query}
                onChange={(event) => {
                  setMention({ source: "button", query: event.target.value })
                  setActiveIndex(0)
                }}
                onKeyDown={(event) => {
                  if (handleMentionKey(event)) {
                    event.preventDefault()
                  }
                }}
                className="w-full border-b border-line dark:border-[#2a2a30] bg-transparent px-3 py-2.5 text-[13.5px] text-fg outline-none placeholder:text-fg-subtle dark:placeholder:text-[#5c5c66]"
              />
            )}
            <AlvyMentionList
              id={mentionListId}
              mentions={mentions}
              activeIndex={Math.min(activeIndex, Math.max(mentions.length - 1, 0))}
              searching={searching}
              onPick={pick}
              onHover={setActiveIndex}
            />
          </div>
        )}
        <AlvyFileChips files={files} onRemove={onRemoveFile} className="mb-3" />

        <textarea
          ref={textareaRef}
          rows={1}
          value={question}
          maxLength={MAX_QUESTION_LENGTH}
          autoFocus={autoFocus}
          // a question, not a credential: no password manager icons or suggestions on it
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          onChange={(event) => changeQuestion(event.target.value, event.target.selectionStart)}
          onKeyDown={handleKeyDown}
          // a mention typed after "@" stops being picked when the field is left
          onBlur={() => setMention((current) => (current?.source === "typed" ? null : current))}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={mention?.source === "typed"}
          aria-controls={mention?.source === "typed" ? mentionListId : undefined}
          aria-activedescendant={mention?.source === "typed" && mentions.length > 0 ? mentionOptionId(mentionListId, activeIndex) : undefined}
          placeholder={compact ? t("compactPlaceholder") : t("placeholder")}
          aria-label={compact ? t("compactPlaceholder") : t("placeholder")}
          className={`block max-h-48 w-full resize-none bg-transparent leading-[1.45] text-fg outline-none placeholder:text-fg-subtle dark:placeholder:text-[#5c5c66] ${compact ? "min-h-[24px] text-[13.5px]" : "min-h-[42px] text-[15px]"}`}
        />

        {uploading && <p role="status" className="mt-1 text-[12.5px] text-fg-muted">{t("uploading")}</p>}
        {failed > 0 && <p role="alert" className="mt-1 text-[12.5px] text-red-700 dark:text-red-300">{t("uploadFailed", { count: failed })}</p>}
        {rejected > 0 && <p role="alert" className="mt-1 text-[12.5px] text-red-700 dark:text-red-300">{t("rejected", { count: rejected })}</p>}

        {/* Wraps in a narrow box (Alvy's side panel), the dictation and send buttons staying on the right. */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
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
          {compact ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label={t("importFile")}
              title={t("importFile")}
              className={`flex size-8 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors duration-150 hover:bg-surface dark:hover:bg-[#1a1a1e] hover:text-fg ${FOCUS_RING}`}
            >
              <Paperclip aria-hidden size={16} />
            </button>
          ) : (
            <button type="button" onClick={() => fileInputRef.current?.click()} className={PILL}>
              <Paperclip aria-hidden size={14} />
              {t("importFile")}
            </button>
          )}
          {!compact && <button
            type="button"
            aria-expanded={mention?.source === "button"}
            onClick={() => {
              setMention((current) => (current?.source === "button" ? null : { source: "button", query: "" }))
              setActiveIndex(0)
            }}
            className={PILL}
          >
            <AtSign aria-hidden size={14} />
            {t("cite")}
          </button>}
          {!compact && department && (
            <Menu
              id={departmentMenuId}
              side="top"
              trigger={{
                variant: "outline",
                pill: true,
                icon: Users,
                className: PILL_BUTTON,
                "aria-label": t("department", { name: department.name }),
                children: (
                  <>
                    {department.name}
                    <ChevronDown aria-hidden />
                  </>
                ),
              }}
              items={departments.map(({ id, name }) => ({ id: String(id), label: name, onSelect: () => onDepartmentChange(id) }))}
            />
          )}

          <div className="ml-auto flex items-center gap-2">
            {/* Off until there's dictation. */}
            <button
              type="button"
              disabled
              aria-label={t("dictate")}
              className="flex size-8 cursor-not-allowed items-center justify-center rounded-full text-fg-muted"
            >
              <Mic aria-hidden size={16} />
            </button>
            {onStop
              ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label={t("stop")}
                  title={t("stop")}
                  className={`flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#f4f4f5] text-black transition-opacity duration-150 hover:opacity-90 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0c] ${FOCUS_RING}`}
                >
                  <Square aria-hidden size={14} fill="currentColor" />
                </button>
              )
              : (
                <button
                  type="button"
                  disabled={!canSend}
                  onClick={send}
                  aria-label={tAskBar("send")}
                  className={`flex size-9 cursor-pointer items-center justify-center rounded-full bg-accent text-black transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0c] ${FOCUS_RING}`}
                >
                  <ArrowUp aria-hidden size={18} />
                </button>
              )}
          </div>
        </div>
      </div>
    </div>
  )
}
