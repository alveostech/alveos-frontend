"use client"

import { useState, type KeyboardEvent } from "react"
import { Bell, Pencil, Plus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ChecklistEdit, IssueChecklistEntry, PersonRef } from "@/app/_lib/issues/types"
import { ChecklistItemModal } from "./ChecklistItemModal"
import { PersonField } from "./IssuePropertyFields"

// In the add form, owner and due date keep a fixed width.
const OWNER_CLASSES = "w-40 shrink-0"
const DUE_CLASSES = "w-36 shrink-0"

const META_CLASSES = "text-xs text-zinc-500 dark:text-zinc-400"

type AddChecklistItemProps = {
  /** Prefixes the fields' ids. */
  id: string
  /** Who can own the item: people with access to the issue. */
  people: PersonRef[]
  onAdd: (item: { text: string, assignee: PersonRef | null, due: string | null }) => void
}

/**
 * "Add item", which turns into the item's text, owner and due date: Enter adds
 * it and keeps the form open for the next, Escape closes it. Not a `<form>`: it
 * can sit inside one, like New issue's.
 */
export const AddChecklistItem = ({ id, people, onAdd }: AddChecklistItemProps) => {
  const t = useTranslations("issueDetail.checklist")
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState("")
  const [assignee, setAssignee] = useState<PersonRef | null>(null)
  const [due, setDue] = useState("")

  const reset = () => {
    setText("")
    setAssignee(null)
    setDue("")
  }

  const close = () => {
    setAdding(false)
    reset()
  }

  const add = () => {
    const trimmed = text.trim()
    if (trimmed) {
      onAdd({ text: trimmed, assignee, due: due || null })
      reset()
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      // Adds the item instead of submitting a surrounding form.
      event.preventDefault()
      add()
    } else if (event.key === "Escape") {
      // Closes the form, not a dialog it may be in.
      event.stopPropagation()
      event.preventDefault()
      close()
    }
  }

  if (!adding) {
    return (
      <Button variant="ghost" size="sm" icon={Plus} onClick={() => setAdding(true)}>
        {t("addItem")}
      </Button>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2 py-1">
      <div className="min-w-40 flex-1">
        <Input
          id={`${id}-text`}
          size="sm"
          autoFocus
          aria-label={t("newItemLabel")}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("newItemPlaceholder")}
        />
      </div>
      <div className={OWNER_CLASSES}>
        <PersonField id={`${id}-owner`} people={people} value={assignee} onChange={setAssignee} noneLabel={t("noOwner")} />
      </div>
      <div className={DUE_CLASSES}>
        <Input
          id={`${id}-due`}
          type="date"
          size="sm"
          variant="inline"
          aria-label={t("due")}
          value={due}
          onChange={(event) => setDue(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <Button size="sm" onClick={add}>
        {t("add")}
      </Button>
      <Button variant="ghost" size="sm" onClick={close}>
        {t("cancel")}
      </Button>
    </div>
  )
}

type IssueChecklistProps = {
  /** Prefixes the controls' ids. */
  id: string
  items: IssueChecklistEntry[]
  /** Who can own an item: people with access to the issue. */
  people: PersonRef[]
  onEdit: (edit: ChecklistEdit) => void
  /** ms since the epoch, for "done … ago". */
  now: number
  /** YYYY-MM-DD key of the current day, to flag late items. */
  today: string
  /** `compact` is denser, with shorter dates (e.g. in the issue drawer). Both list every item, done ones struck through. */
  variant?: "full" | "compact"
}

/**
 * An issue's follow-ups: who owns each one, when it's due and whether a
 * reminder (an email the morning it's due) is on. Ticking an item off is
 * immediate; its details are edited in a modal from its pencil, saved together.
 * Controlled: the parent keeps the list.
 */
export const IssueChecklist = ({ id, items, people, onEdit, now, today, variant = "full" }: IssueChecklistProps) => {
  const t = useTranslations("issueDetail.checklist")
  const format = useFormatter()
  const compact = variant === "compact"
  // The item in the modal, kept after closing so the form doesn't empty while it fades out.
  const [editing, setEditing] = useState<IssueChecklistEntry | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const dueLabel = (item: IssueChecklistEntry) => {
    if (item.due === null) {
      return null
    }
    const dueDate = fromDateKey(item.due)
    if (item.due < today) {
      const relative = format.relativeTime(dueDate, { now: fromDateKey(today), unit: "day" })
      return <span className="text-xs font-medium text-red-700 dark:text-red-400">{compact ? relative : t("dueRelative", { relative })}</span>
    }
    return (
      <span className={META_CLASSES}>
        {format.dateTime(dueDate, compact ? { weekday: "short" } : { weekday: "short", day: "numeric", month: "short" })}
      </span>
    )
  }

  return (
    <ul className="flex flex-col">
      {items.length === 0 && <li className="pb-1 text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</li>}
      {items.map((item) => {
        const itemId = `${id}-item-${item.id}`

        return (
          <li
            key={item.id}
            className={`flex items-center gap-2.5 text-sm ${
              compact ? "py-1" : "border-t border-black/5 py-1.5 first:border-0 dark:border-white/10"
            }`}
          >
            <Checkbox
              id={`${itemId}-done`}
              aria-label={t("markDone", { text: item.text })}
              checked={item.doneAt !== null}
              onChange={(event) => onEdit({ kind: "toggle", itemId: item.id, done: event.target.checked })}
            />
            {item.doneAt !== null ? (
              <>
                <span className="min-w-0 flex-1 text-zinc-500 line-through dark:text-zinc-400">{item.text}</span>
                {item.assignee && (
                  <span title={item.assignee.name}>
                    <Avatar name={item.assignee.name} />
                  </span>
                )}
                <span className={META_CLASSES}>{t("doneAt", { relative: format.relativeTime(new Date(item.doneAt), now) })}</span>
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1 text-black dark:text-zinc-50">{item.text}</span>
                {item.assignee ? (
                  <span title={item.assignee.name}>
                    <Avatar name={item.assignee.name} />
                  </span>
                ) : (
                  <span
                    role="img"
                    aria-label={t("noOwner")}
                    title={t("noOwner")}
                    className="size-5 rounded-full border border-dashed border-zinc-400 dark:border-zinc-500"
                  />
                )}
                {dueLabel(item)}
                {item.reminder && <Bell role="img" aria-label={t("reminderOn")} className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />}
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={Pencil}
                  aria-label={t("editItem", { text: item.text })}
                  title={t("editItem", { text: item.text })}
                  onClick={() => {
                    setEditing(item)
                    setModalOpen(true)
                  }}
                />
              </>
            )}
          </li>
        )
      })}
      <li className={!compact && items.length > 0 ? "border-t border-black/5 pt-1 dark:border-white/10" : ""}>
        <AddChecklistItem id={`${id}-new-item`} people={people} onAdd={(item) => onEdit({ kind: "add", ...item })} />
      </li>
      <ChecklistItemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        item={editing}
        people={people}
        onSave={(details) => {
          if (editing) {
            onEdit({ kind: "update", itemId: editing.id, details })
          }
          setModalOpen(false)
        }}
      />
    </ul>
  )
}
