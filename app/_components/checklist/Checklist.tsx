"use client"

import { useState, type KeyboardEvent, type ReactNode } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { BODY_TEXT, BOX, DIVIDER, LABEL_TEXT, MUTED_TEXT, SECTION_TITLE } from "@/app/_components/issue-detail/styles"

export type ChecklistItem = { id: string, text: string, done: boolean }

type ChecklistProps = {
  /** Prefix of the items' ids, unique on the page. */
  id: string
  items: ChecklistItem[]
  onToggle: (id: string) => void
  onAdd: (text: string) => void
  title?: string
  /** Shown after the counter, e.g. who filled the list in. */
  badge?: ReactNode
}

const ROW_CLASSES = `flex min-h-10 items-center gap-3 border-b px-4 ${DIVIDER}`

/** A titled to-do list with a done/total counter and an "Add item" row. */
export const Checklist = ({ id, items, onToggle, onAdd, title, badge }: ChecklistProps) => {
  const t = useTranslations("checklist")
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState("")
  const done = items.filter((item) => item.done).length

  const commit = () => {
    if (draft.trim()) {
      onAdd(draft.trim())
    }
    setDraft("")
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      // Inside a form, Enter would submit it.
      event.preventDefault()
      commit()
    } else if (event.key === "Escape") {
      // Keep Escape from closing the dialog around the list.
      event.preventDefault()
      event.stopPropagation()
      setDraft("")
      setAdding(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className={`flex items-baseline gap-2 ${SECTION_TITLE}`}>
          {title ?? t("title")}
          <span aria-hidden className={`font-mono text-xs font-normal ${LABEL_TEXT}`}>
            {done}/{items.length}
          </span>
          <span className="sr-only">{t("progress", { done, total: items.length })}</span>
        </h3>
        {badge}
      </div>
      <ul className={`overflow-hidden ${BOX}`}>
        {items.map((item) => (
          <li key={item.id}>
            <label htmlFor={`${id}-${item.id}`} className={`${ROW_CLASSES} cursor-pointer`}>
              <input
                id={`${id}-${item.id}`}
                type="checkbox"
                checked={item.done}
                onChange={() => onToggle(item.id)}
                className="size-4 shrink-0 cursor-pointer accent-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:accent-zinc-50 dark:focus-visible:outline-zinc-50"
              />
              <span className={`text-sm ${item.done ? `line-through ${MUTED_TEXT}` : BODY_TEXT}`}>{item.text}</span>
            </label>
          </li>
        ))}
        {adding && (
          <li className={ROW_CLASSES}>
            <Plus aria-hidden className={`size-4 shrink-0 ${LABEL_TEXT}`} strokeWidth={2} />
            <input
              autoFocus
              aria-label={t("newItem")}
              placeholder={t("newItem")}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                commit()
                setAdding(false)
              }}
              className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600 ${BODY_TEXT}`}
            />
          </li>
        )}
        {!adding && (
          <li>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className={`flex min-h-10 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm transition-colors hover:bg-black/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:hover:bg-white/5 dark:focus-visible:outline-zinc-50 ${LABEL_TEXT}`}
            >
              <Plus aria-hidden className="size-4 shrink-0" strokeWidth={2} />
              {t("addItem")}
            </button>
          </li>
        )}
      </ul>
    </div>
  )
}
