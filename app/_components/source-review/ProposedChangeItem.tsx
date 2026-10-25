"use client"

import { useState, type ReactNode } from "react"
import { Bell } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import { ISSUE_PRIORITIES, type ChangeDecision, type ProposedChange, type SourceReview } from "@/app/_lib/issues/types"
import { TimestampButton } from "./SourceTranscript"

/** The value of `Select` for "nobody". */
const UNASSIGNED = ""

const OLD_CLASSES = "text-zinc-500 line-through dark:text-zinc-400"

type ChangeBodyProps = {
  change: ProposedChange
}

/** What a proposed change would do, in a sentence or two. */
const ChangeBody = ({ change }: ChangeBodyProps) => {
  const t = useTranslations("sourceReview.changes")
  const tPriority = useTranslations("issuePriority")
  const format = useFormatter()
  const tags = {
    old: (chunks: ReactNode) => <span className={OLD_CLASSES}>{chunks}</span>,
    b: (chunks: ReactNode) => <b className="font-semibold text-black dark:text-zinc-50">{chunks}</b>,
    issue: (chunks: ReactNode) => <span className="underline underline-offset-2">{chunks}</span>,
  }

  switch (change.kind) {
    case "note":
      return change.body
    case "field":
      return t.rich("fieldBody", { ...tags, name: change.name, from: change.from ?? t("empty"), to: change.to })
    case "checklistItem":
      return (
        <span className="flex flex-col gap-1">
          {change.text}
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            {change.assignee ? (
              <span className="flex items-center gap-1.5">
                <Avatar name={change.assignee.name} decorative />
                {change.assignee.name}
              </span>
            ) : (
              t("noOwner")
            )}
            {change.due && <span>{format.dateTime(fromDateKey(change.due), { weekday: "short", day: "numeric", month: "short" })}</span>}
            {change.reminder && (
              <span className="flex items-center gap-1">
                <Bell aria-hidden className="size-3.5" />
                {t("reminder")}
              </span>
            )}
          </span>
        </span>
      )
    case "status":
      return (
        <>
          {t.rich("fromTo", { ...tags, from: change.from.name, to: change.to.name })}
          {change.to.kind === "waiting" && <span className="text-xs text-zinc-500 dark:text-zinc-400"> {t("slaPauses")}</span>}
        </>
      )
    case "assignee":
      return t.rich("fromTo", { ...tags, from: change.from?.name ?? t("unassigned"), to: change.to.name })
    case "priority":
      return t.rich("fromTo", {
        ...tags,
        from: tPriority(`values.${change.from}`),
        to: tPriority(`values.${change.to}`),
      })
    case "otherIssue":
      return t.rich("otherIssueBody", { ...tags, title: change.issue.title, department: change.department, note: change.note })
    case "newIssue":
      return t.rich("newIssueBody", { ...tags, type: change.type, department: change.department, title: change.title })
  }
}

type ChangeEditorProps = {
  /** Prefixes the fields' ids. */
  id: string
  change: ProposedChange
  options: SourceReview["options"]
  onChange: (change: ProposedChange) => void
}

/** The fields to adjust a proposed change before accepting it, by kind. */
const ChangeEditor = ({ id, change, options, onChange }: ChangeEditorProps) => {
  const t = useTranslations("sourceReview.changes")
  const tPriority = useTranslations("issuePriority")
  const people = options.people.map((person) => ({ value: String(person.id), label: person.name }))
  const personById = (value: string) => options.people.find((person) => String(person.id) === value) ?? null

  switch (change.kind) {
    case "note":
      return <Textarea id={`${id}-body`} label={t("fields.text")} rows={3} value={change.body} onChange={(event) => onChange({ ...change, body: event.target.value })} />
    case "otherIssue":
      return <Textarea id={`${id}-note`} label={t("fields.note")} rows={3} value={change.note} onChange={(event) => onChange({ ...change, note: event.target.value })} />
    case "field":
      return <Input id={`${id}-value`} size="sm" label={change.name} value={change.to} onChange={(event) => onChange({ ...change, to: event.target.value })} />
    case "newIssue":
      return <Input id={`${id}-title`} size="sm" label={t("fields.title")} value={change.title} onChange={(event) => onChange({ ...change, title: event.target.value })} />
    case "checklistItem":
      return (
        <div className="flex flex-col gap-3">
          <Input id={`${id}-text`} size="sm" label={t("fields.text")} value={change.text} onChange={(event) => onChange({ ...change, text: event.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              id={`${id}-owner`}
              size="sm"
              label={t("fields.owner")}
              options={[{ value: UNASSIGNED, label: t("noOwner") }, ...people]}
              value={change.assignee ? String(change.assignee.id) : UNASSIGNED}
              onChange={(value) => onChange({ ...change, assignee: personById(value) })}
            />
            <Input
              id={`${id}-due`}
              type="date"
              size="sm"
              label={t("fields.due")}
              value={change.due ?? ""}
              onChange={(event) => onChange({ ...change, due: event.target.value || null })}
            />
          </div>
          <Checkbox
            id={`${id}-reminder`}
            label={t("fields.reminder")}
            checked={change.reminder}
            onChange={(event) => onChange({ ...change, reminder: event.target.checked })}
          />
        </div>
      )
    case "status":
      return (
        <Select
          id={`${id}-status`}
          size="sm"
          label={t("fields.status")}
          options={options.statuses.map((status) => ({ value: String(status.id), label: status.name }))}
          value={String(change.to.id)}
          onChange={(value) => {
            const status = options.statuses.find((item) => String(item.id) === value)
            if (status) {
              onChange({ ...change, to: status })
            }
          }}
        />
      )
    case "assignee":
      return (
        <Select
          id={`${id}-assignee`}
          size="sm"
          label={t("fields.assignee")}
          options={people}
          value={String(change.to.id)}
          onChange={(value) => {
            const person = personById(value)
            if (person) {
              onChange({ ...change, to: person })
            }
          }}
        />
      )
    case "priority":
      return (
        <Select
          id={`${id}-priority`}
          size="sm"
          label={t("fields.priority")}
          options={ISSUE_PRIORITIES.map((priority) => ({ value: priority, label: tPriority(`values.${priority}`) }))}
          value={change.to}
          onChange={(value) => {
            const priority = ISSUE_PRIORITIES.find((item) => item === value)
            if (priority) {
              onChange({ ...change, to: priority })
            }
          }}
        />
      )
  }
}

type ProposedChangeItemProps = {
  /** Prefixes the item's field ids. */
  id: string
  decision: ChangeDecision
  options: SourceReview["options"]
  /** The source has a timeline, so the change links to its moment. */
  timed: boolean
  onChange: (decision: ChangeDecision) => void
  onSeek: (at: number) => void
}

/**
 * One change of a source's review: what it would do, where in the source it
 * comes from, and the reviewer's call. Editing accepts the change once done.
 */
export const ProposedChangeItem = ({ id, decision, options, timed, onChange, onSeek }: ProposedChangeItemProps) => {
  const t = useTranslations("sourceReview.changes")
  const { change, accepted } = decision
  // The change being edited, kept apart until "Done".
  const [draft, setDraft] = useState<ProposedChange | null>(null)
  const editing = draft !== null
  const state = editing ? "editing" : accepted ? null : "rejected"

  return (
    <li
      className={`flex gap-3 rounded-lg border p-3 ${
        editing
          ? "border-black ring-1 ring-black dark:border-zinc-50 dark:ring-zinc-50"
          : accepted
            ? "border-black/10 bg-white dark:border-white/[.145] dark:bg-black"
            : "border-black/8 bg-zinc-50 dark:border-white/10 dark:bg-white/[.03]"
      }`}
    >
      <Checkbox
        id={`${id}-accept`}
        aria-label={t("accept")}
        checked={accepted}
        disabled={editing}
        onChange={(event) => onChange({ ...decision, accepted: event.target.checked })}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          {state ? t("kindWithState", { kind: t(`kinds.${change.kind}`), state: t(`states.${state}`) }) : t(`kinds.${change.kind}`)}
        </p>
        {editing ? (
          <ChangeEditor id={id} change={draft} options={options} onChange={setDraft} />
        ) : (
          <div className={`text-sm leading-snug ${accepted ? "text-black dark:text-zinc-50" : "text-zinc-500 dark:text-zinc-400"}`}>
            <ChangeBody change={change} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          {timed && <TimestampButton at={change.at} label={t("fromTime", { time: formatTimestamp(change.at) })} onSeek={onSeek} />}
          <span className="flex-1" />
          {editing ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => setDraft(null)}>
                {t("cancel")}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  onChange({ change: draft, accepted: true })
                  setDraft(null)
                }}
              >
                {t("done")}
              </Button>
            </>
          ) : accepted ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => setDraft(change)}>
                {t("edit")}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onChange({ ...decision, accepted: false })}>
                {t("reject")}
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => onChange({ ...decision, accepted: true })}>
              {t("undo")}
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

type AppliedChangeItemProps = {
  change: ProposedChange
  /** The source has a timeline, so the change links to its moment. */
  timed: boolean
  onSeek: (at: number) => void
}

/** A change a processed source applied to its issue, read-only. */
export const AppliedChangeItem = ({ change, timed, onSeek }: AppliedChangeItemProps) => {
  const t = useTranslations("sourceReview.changes")
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-black/10 bg-white p-3 dark:border-white/[.145] dark:bg-black">
      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">{t(`kinds.${change.kind}`)}</p>
      <div className="text-sm leading-snug text-black dark:text-zinc-50">
        <ChangeBody change={change} />
      </div>
      {timed && (
        <div className="flex">
          <TimestampButton at={change.at} label={t("fromTime", { time: formatTimestamp(change.at) })} onSeek={onSeek} />
        </div>
      )}
    </li>
  )
}
