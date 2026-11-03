"use client"

import { Bell, Pencil, X } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { AddChecklistItem } from "@/app/_components/issue-detail/IssueChecklist"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { IssueChecklistEntry, PersonRef } from "@/app/_lib/issues/types"

type NewIssueChecklistProps = {
  /** Prefixes the ids inside. */
  id: string
  items: IssueChecklistEntry[]
  /** Who can own an item. */
  people: PersonRef[]
  onChange: (items: IssueChecklistEntry[]) => void
  /** Opens the item's details: the modal has a form of its own, so it can't live inside New issue's. */
  onEditItem: (item: IssueChecklistEntry) => void
}

/** The checklist of an issue that doesn't exist yet: nothing to tick off, and an item can still be dropped. */
export const NewIssueChecklist = ({ id, items, people, onChange, onEditItem }: NewIssueChecklistProps) => {
  const t = useTranslations("issueDetail.checklist")
  const format = useFormatter()
  const labelId = `${id}-label`

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium text-black dark:text-zinc-50">
        {t("title")}
      </span>
      <ul className="flex flex-col">
        {items.length === 0 && <li className="pb-1 text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</li>}
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2.5 border-t border-black/5 py-1.5 text-sm first:border-0 dark:border-white/10">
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
            {item.due !== null && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {format.dateTime(fromDateKey(item.due), { weekday: "short", day: "numeric", month: "short" })}
              </span>
            )}
            {item.reminder && <Bell role="img" aria-label={t("reminderOn")} className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />}
            <Button
              variant="ghost"
              size="sm"
              square
              icon={Pencil}
              aria-label={t("editItem", { text: item.text })}
              title={t("editItem", { text: item.text })}
              onClick={() => onEditItem(item)}
            />
            <Button
              variant="ghost"
              size="sm"
              square
              icon={X}
              aria-label={t("removeItem", { text: item.text })}
              title={t("removeItem", { text: item.text })}
              onClick={() => onChange(items.filter((other) => other.id !== item.id))}
            />
          </li>
        ))}
        <li className={items.length > 0 ? "border-t border-black/5 pt-1 dark:border-white/10" : ""}>
          <AddChecklistItem
            id={`${id}-new-item`}
            people={people}
            onAdd={(item) =>
              onChange([...items, { ...item, id: Math.max(0, ...items.map((other) => other.id)) + 1, doneAt: null, reminder: false }])
            }
          />
        </li>
      </ul>
    </div>
  )
}
