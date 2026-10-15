"use client"

import { useState, type KeyboardEvent, type ReactNode } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"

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

const ROW_CLASSES = "flex min-h-12 items-center gap-3 border-b border-[#E3E9E8] px-4"

/** A titled to-do list with a done/total counter and an "Add item" row. Always light. */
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
        <h3 className="flex items-baseline gap-2 text-[15px] font-semibold text-[#12201F]">
          {title ?? t("title")}
          <span aria-hidden className="font-mono text-[12.5px] font-medium text-[#4F6260]">
            {done}/{items.length}
          </span>
          <span className="sr-only">{t("progress", { done, total: items.length })}</span>
        </h3>
        {badge}
      </div>
      <ul className="overflow-hidden rounded-[10px] border border-[#DCE4E3]">
        {items.map((item) => (
          <li key={item.id}>
            <label htmlFor={`${id}-${item.id}`} className={`${ROW_CLASSES} cursor-pointer`}>
              <input
                id={`${id}-${item.id}`}
                type="checkbox"
                checked={item.done}
                onChange={() => onToggle(item.id)}
                className="size-[18px] shrink-0 cursor-pointer accent-[#0B6670] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
              />
              <span className={`text-sm ${item.done ? "text-[#4F6260] line-through" : "text-[#12201F]"}`}>{item.text}</span>
            </label>
          </li>
        ))}
        {adding && (
          <li className={ROW_CLASSES}>
            <Plus aria-hidden className="size-4 shrink-0 text-[#4F6260]" strokeWidth={2} />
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
              className="min-w-0 flex-1 bg-transparent text-sm text-[#12201F] outline-none placeholder:text-[#8A9A98]"
            />
          </li>
        )}
        {!adding && (
          <li>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex min-h-[46px] w-full cursor-pointer items-center gap-3 px-4 text-left text-[13.5px] text-[#4F6260] transition-colors hover:bg-[#FAFCFC] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B6670]"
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
