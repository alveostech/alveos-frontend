"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { ArrowUp, AtSign, BookOpen, ChevronDown, CircleAlert, Folders, Mic, Paperclip, Square, Users, Zap, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { SwitchButton } from "@/app/_components/input/Switch"
import { Menu } from "@/app/_components/menu/Menu"
import { AlvyFileChips } from "./AlvyFileChips"
import { ALVY_FILE_ACCEPT, type AlvyFile } from "./use-alvy-files"
import { useAutoCreateTickets } from "./use-auto-create-tickets"

export type AlvyCitationKind = "issue" | "department" | "project" | "article"

export type AlvyCitation = { id: string, kind: AlvyCitationKind, label: string }

const CITATION_ICONS: Record<AlvyCitationKind, LucideIcon> = {
  issue: CircleAlert,
  department: Users,
  project: Folders,
  article: BookOpen,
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
  departments: string[]
  citations: AlvyCitation[]
  autoFocus?: boolean
}

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60"

const PILL = `inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-full border border-[#2a2a30] bg-[#0e0e10] px-[11px] text-[12.5px] text-[#d4d4d8] transition-colors duration-150 hover:bg-[#1a1a1e] ${FOCUS_RING}`

// The same pill on a `Button`, which brings its own classes.
const PILL_BUTTON = `h-[30px]! gap-1.5! border-[#2a2a30]! bg-[#0e0e10]! px-[11px]! text-[12.5px]! font-normal! text-[#d4d4d8]! hover:bg-[#1a1a1e]! [&_svg]:size-3.5 ${FOCUS_RING}`

/** Longest question the API takes. */
const MAX_QUESTION_LENGTH = 2000

/** What to ask Alvy: a framed text box with attachments, citations, the department and send. Dark-only. */
export const AlvyComposer = ({ onSend, files, rejected, onAddFiles, onRemoveFile, onStop, departments, citations, autoFocus = false }: AlvyComposerProps) => {
  const t = useTranslations("alvyComposer")
  const tAskBar = useTranslations("askBar")
  const { enabled: autoCreate, change: changeAutoCreate } = useAutoCreateTickets()
  const [question, setQuestion] = useState("")
  const [department, setDepartment] = useState(departments[0])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const autoCreateLabelId = useId()
  const citeMenuId = useId()
  const departmentMenuId = useId()
  const uploading = files.some((file) => file.status === "uploading")
  const failed = files.filter((file) => file.status === "failed").length
  const canSend = question.trim().length > 0 && !uploading && !onStop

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
      onSend(question.trim())
      setQuestion("")
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  const cite = (label: string) => {
    setQuestion((current) => `${current}${current && !current.endsWith(" ") ? " " : ""}@${label} `)
    textareaRef.current?.focus()
  }

  return (
    <div className="w-full rounded-[22px] border border-[rgba(245,211,59,.18)] bg-linear-to-b from-[rgba(245,211,59,.10)] to-[rgba(245,211,59,.03)] p-1.5">
      <div className="flex items-center justify-between gap-3 px-3 pt-1.5 pb-2 text-[12.5px]">
        <span className="flex min-w-0 items-center gap-1.5 text-[#e9d27a]">
          <Zap aria-hidden size={13} className="shrink-0" />
          <span className="truncate">{t("permissions")}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-[#d4d4d8]">
          <span id={autoCreateLabelId}>{t("autoCreate")}</span>
          <SwitchButton tone="alvy" size="sm" checked={autoCreate} onChange={changeAutoCreate} labelledBy={autoCreateLabelId} />
        </span>
      </div>

      <div className="rounded-[17px] border border-[#26262c] bg-[#0a0a0c] px-3.5 pt-3.5 pb-3 focus-within:border-[#f5d33b]/40">
        <AlvyFileChips files={files} onRemove={onRemoveFile} className="mb-3" />

        <textarea
          ref={textareaRef}
          rows={1}
          value={question}
          maxLength={MAX_QUESTION_LENGTH}
          autoFocus={autoFocus}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          className="block max-h-48 min-h-[42px] w-full resize-none bg-transparent text-[15px] leading-[1.45] text-[#f4f4f5] outline-none placeholder:text-[#5c5c66]"
        />

        {uploading && <p role="status" className="mt-1 text-[12.5px] text-[#a1a1aa]">{t("uploading")}</p>}
        {failed > 0 && <p role="alert" className="mt-1 text-[12.5px] text-red-300">{t("uploadFailed", { count: failed })}</p>}
        {rejected > 0 && <p role="alert" className="mt-1 text-[12.5px] text-red-300">{t("rejected", { count: rejected })}</p>}

        <div className="mt-2 flex items-center gap-2">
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
          <button type="button" onClick={() => fileInputRef.current?.click()} className={PILL}>
            <Paperclip aria-hidden size={14} />
            {t("importFile")}
          </button>
          <Menu
            id={citeMenuId}
            side="top"
            trigger={{ variant: "outline", pill: true, icon: AtSign, className: PILL_BUTTON, children: t("cite") }}
            items={citations.map((citation) => ({
              id: citation.id,
              label: citation.label,
              icon: CITATION_ICONS[citation.kind],
              onSelect: () => cite(citation.label),
            }))}
          />
          <Menu
            id={departmentMenuId}
            side="top"
            trigger={{
              variant: "outline",
              pill: true,
              icon: Users,
              className: PILL_BUTTON,
              "aria-label": t("department", { name: department }),
              children: (
                <>
                  {department}
                  <ChevronDown aria-hidden />
                </>
              ),
            }}
            items={departments.map((name) => ({ id: name, label: name, onSelect: () => setDepartment(name) }))}
          />

          <div className="ml-auto flex items-center gap-2">
            {/* Off until there's dictation. */}
            <button
              type="button"
              disabled
              aria-label={t("dictate")}
              className="flex size-8 cursor-not-allowed items-center justify-center rounded-full text-[#a1a1aa]"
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
                  className={`flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#f5d33b] text-black transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0c] ${FOCUS_RING}`}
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
