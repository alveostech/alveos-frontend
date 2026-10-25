"use client"

import { useState, type FormEvent } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"

type ComposerMode = "reply" | "note"

type IssueComposerProps = {
  /** Prefixes the message field's id. */
  id: string
  /** Who sees a reply, e.g. the customer's name. */
  requester: string
  /** `full` is a textarea in a framed box (the page); `compact` a single line (the drawer's footer). */
  variant?: "full" | "compact"
  onSend: (message: { body: string, internal: boolean }) => void
}

/** Writes on an issue: a reply the requester sees, or an internal note only the team sees. */
export const IssueComposer = ({ id, requester, variant = "full", onSend }: IssueComposerProps) => {
  const t = useTranslations("issueDetail.composer")
  const [mode, setMode] = useState<ComposerMode>("reply")
  const [body, setBody] = useState("")
  const fieldId = `${id}-message`
  const internal = mode === "note"
  const placeholder = internal ? t("notePlaceholder") : t("replyPlaceholder", { name: requester })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = body.trim()
    if (!trimmed) {
      return
    }
    onSend({ body: trimmed, internal })
    setBody("")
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

  if (variant === "compact") {
    return (
      <form noValidate onSubmit={handleSubmit} className="flex w-full flex-col gap-2">
        {modeSwitch}
        <div className="flex gap-2">
          <label htmlFor={fieldId} className="sr-only">
            {t("messageLabel")}
          </label>
          <input
            id={fieldId}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={placeholder}
            className="h-9 min-w-0 flex-1 rounded-lg border border-black/15 bg-transparent px-3 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/40"
          />
          <Button type="submit" size="md">
            {t("send")}
          </Button>
        </div>
      </form>
    )
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="overflow-hidden rounded-lg border border-black/12 dark:border-white/20"
    >
      <div className="border-b border-black/8 bg-zinc-50 p-1.5 dark:border-white/[.145] dark:bg-white/[.03]">{modeSwitch}</div>
      <label htmlFor={fieldId} className="sr-only">
        {t("messageLabel")}
      </label>
      <textarea
        id={fieldId}
        rows={3}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={placeholder}
        className="block w-full resize-none bg-transparent px-3 py-2.5 text-sm outline-none"
      />
      <div className="flex justify-end border-t border-black/5 px-3 py-2 dark:border-white/10">
        <Button type="submit" size="sm">
          {internal ? t("addNote") : t("sendReply")}
        </Button>
      </div>
    </form>
  )
}
