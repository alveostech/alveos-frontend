"use client"

import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react"
import { Paperclip, Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { MentionMenu } from "@/app/_components/mention-menu/MentionMenu"
import { MessageAttachments } from "@/app/_components/message-attachments/MessageAttachments"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import type { MessageAttachment, OutgoingMessage, PersonRef } from "@/app/_lib/issues/types"

type ComposerMode = "reply" | "note"

const ERROR_MESSAGES = { send: "sendError", attach: "attachError", draft: "draftError" } as const

// Enough to pick from while typing; more letters narrow it down.
const MAX_SUGGESTIONS = 5

type IssueComposerProps = {
  /** Prefixes the message field's id. */
  id: string
  /** Who sees a reply, e.g. the customer's name. */
  requester: string
  /** `full` is a textarea in a framed box (the page); `compact` a single line (the drawer's footer). */
  variant?: "full" | "compact"
  /** Who "@" can mention: the issue's department. */
  people?: PersonRef[]
  /** Resolves to whether it was sent; the text stays when it wasn't. */
  onSend: (message: OutgoingMessage) => Promise<boolean>
  /** Uploads a file to send with the message; without it, there's no attach button. */
  onUpload?: (file: File) => Promise<MessageAttachment | null>
  /** Drafts a reply with the language model, `null` when it can't; without it, there's no draft button. */
  onDraft?: () => Promise<string | null>
}

/** What's typed after an "@" right before the caret, and where that "@" is; `null` when the caret isn't in a mention. */
const mentionAt = (value: string, caret: number) => {
  const match = /(?:^|\s)@([^\s@]*)$/.exec(value.slice(0, caret))
  return match ? { start: caret - match[1].length - 1, query: match[1] } : null
}

/**
 * Writes on an issue: a reply the requester sees, or an internal note only the team sees.
 * "@" suggests people to mention; files can go with the message.
 */
export const IssueComposer = ({ id, requester, variant = "full", people = [], onSend, onUpload, onDraft }: IssueComposerProps) => {
  const t = useTranslations("issueDetail.composer")
  const [mode, setMode] = useState<ComposerMode>("reply")
  const [body, setBody] = useState("")
  const [attachments, setAttachments] = useState<MessageAttachment[]>([])
  const [uploading, setUploading] = useState(0)
  const [sending, setSending] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [error, setError] = useState<"send" | "attach" | "draft" | null>(null)
  const [mention, setMention] = useState<{ start: number, query: string } | null>(null)
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const fieldId = `${id}-message`
  const menuId = `${id}-mentions`
  const internal = mode === "note"
  const placeholder = internal ? t("notePlaceholder") : t("replyPlaceholder", { name: requester })

  const query = mention?.query.toLowerCase() ?? ""
  const suggestions = mention
    ? people.filter((person) => person.name.toLowerCase().includes(query)).slice(0, MAX_SUGGESTIONS)
    : []

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value, selectionStart } = event.target
    setBody(value)
    setMention(mentionAt(value, selectionStart ?? value.length))
  }

  const pick = (person: PersonRef) => {
    if (!mention) {
      return
    }
    const inserted = `@${person.name} `
    const next = body.slice(0, mention.start) + inserted + body.slice(mention.start + 1 + mention.query.length)
    setBody(next)
    setMention(null)
    const caret = mention.start + inserted.length
    requestAnimationFrame(() => fieldRef.current?.setSelectionRange(caret, caret))
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (suggestions.length === 0) {
      return
    }
    if (event.key === "Enter") {
      event.preventDefault()
      pick(suggestions[0])
    }
    if (event.key === "Escape") {
      // closes the menu, not the drawer around it
      event.stopPropagation()
      event.preventDefault()
      setMention(null)
    }
  }

  const attach = async(files: File[]) => {
    if (!onUpload) {
      return
    }
    setError(null)
    setUploading((count) => count + files.length)
    await Promise.all(files.map(async(file) => {
      const attachment = await onUpload(file)
      setUploading((count) => count - 1)
      if (attachment) {
        setAttachments((current) => [...current, attachment])
      } else {
        setError("attach")
      }
    }))
  }

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    // the same file can be picked again after removing it
    event.target.value = ""
    void attach(files)
  }

  /** Puts a drafted reply in the field, replacing what was typed, as a reply to the requester. */
  const draft = async() => {
    if (!onDraft || drafting) {
      return
    }
    setDrafting(true)
    setError(null)
    const drafted = await onDraft()
    setDrafting(false)
    if (drafted === null) {
      setError("draft")
      return
    }
    setMode("reply")
    setBody(drafted)
    setMention(null)
    requestAnimationFrame(() => fieldRef.current?.focus())
  }

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    const trimmed = body.trim()
    if (!trimmed || sending || uploading > 0) {
      return
    }
    setSending(true)
    setError(null)
    const sent = await onSend({
      body: trimmed,
      internal,
      mentionedUserIds: people.filter((person) => trimmed.includes(`@${person.name}`)).map((person) => person.id),
      attachments,
    })
    setSending(false)
    if (!sent) {
      setError("send")
      return
    }
    setBody("")
    setAttachments([])
    setMention(null)
  }

  const modeSwitch = (
    <SegmentedControl
      label={t("modeLabel")}
      size="md"
      value={mode}
      onChange={setMode}
      items={[
        { value: "reply", label: t("modes.reply") },
        { value: "note", label: t("modes.note") },
      ]}
    />
  )

  const fieldProps = {
    id: fieldId,
    value: body,
    onChange: handleChange,
    onKeyDown: handleKeyDown,
    placeholder,
    "aria-controls": suggestions.length > 0 ? menuId : undefined,
    "aria-expanded": suggestions.length > 0,
  }

  const attachButton = onUpload && (
    <>
      <input ref={fileRef} type="file" multiple hidden onChange={handleFiles} />
      <Button
        variant="ghost"
        size={variant === "compact" ? "md" : "sm"}
        square
        icon={Paperclip}
        aria-label={t("attach")}
        title={t("attach")}
        loading={uploading > 0}
        onClick={() => fileRef.current?.click()}
      />
    </>
  )

  const draftButton = onDraft && (
    <Button
      variant="ghost"
      size={variant === "compact" ? "md" : "sm"}
      square={variant === "compact"}
      icon={Sparkles}
      aria-label={t("draftReply")}
      title={t("draftReply")}
      loading={drafting}
      onClick={() => void draft()}
    >
      {t("draftReply")}
    </Button>
  )

  const extras = (attachments.length > 0 || error) && (
    <div className="flex flex-col gap-1.5">
      <MessageAttachments attachments={attachments} onRemove={(removed) => setAttachments((current) => current.filter((item) => item.id !== removed.id))} />
      {error && (
        <p aria-live="polite" className="text-xs text-red-600 dark:text-red-400">
          {t(ERROR_MESSAGES[error])}
        </p>
      )}
    </div>
  )

  const menu = <MentionMenu id={menuId} people={suggestions} onPick={pick} />
  const busy = sending || uploading > 0 || drafting

  if (variant === "compact") {
    return (
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="flex w-full flex-col gap-2">
        {modeSwitch}
        {extras}
        <div className="flex gap-2">
          <label htmlFor={fieldId} className="sr-only">
            {t("messageLabel")}
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              ref={fieldRef}
              {...fieldProps}
              className="h-9 w-full rounded-lg border border-black/15 bg-transparent px-3 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/40"
            />
            {menu}
          </div>
          {draftButton}
          {attachButton}
          <Button type="submit" size="md" loading={sending} disabled={busy}>
            {t("send")}
          </Button>
        </div>
      </form>
    )
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="rounded-lg border border-black/12 dark:border-white/20"
    >
      <div className="rounded-t-lg border-b border-black/8 bg-zinc-50 p-1.5 dark:border-white/[.145] dark:bg-white/[.03]">{modeSwitch}</div>
      <label htmlFor={fieldId} className="sr-only">
        {t("messageLabel")}
      </label>
      <div className="relative">
        <textarea
          ref={fieldRef}
          rows={3}
          {...fieldProps}
          className="block w-full resize-none bg-transparent px-3 py-2.5 text-sm outline-none"
        />
        {menu}
      </div>
      {extras && <div className="px-3 pb-2">{extras}</div>}
      <div className="flex items-center justify-end gap-2 border-t border-black/5 px-3 py-2 dark:border-white/10">
        {draftButton && <div className="mr-auto">{draftButton}</div>}
        {attachButton}
        <Button type="submit" size="sm" loading={sending} disabled={busy}>
          {internal ? t("addNote") : t("sendReply")}
        </Button>
      </div>
    </form>
  )
}
