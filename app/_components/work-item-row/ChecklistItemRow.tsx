import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import type { ChecklistItem } from "@/app/_lib/issues/types"
import { WorkItemMeta, WorkItemRow } from "./WorkItemRow"

type ChecklistItemRowProps = {
  item: ChecklistItem
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Extra `WorkItemMeta` that depends on where the row is shown, e.g. its due date. */
  extraMeta?: ReactNode
  /** Opens the issue the item belongs to, e.g. in the drawer. */
  onOpen?: () => void
}

/** A checklist item in a work list, with the issue it belongs to and its reminder. */
export const ChecklistItemRow = ({ item, checked, onCheckedChange, extraMeta, onOpen }: ChecklistItemRowProps) => {
  const t = useTranslations("workItemRow")
  const format = useFormatter()
  return (
    <WorkItemRow
      leading={
        <Checkbox
          id={`checklist-item-${item.id}`}
          aria-label={t("markDone", { text: item.text })}
          checked={checked}
          onChange={(event) => onCheckedChange(event.target.checked)}
        />
      }
      title={<span className={checked ? "text-zinc-500 line-through dark:text-zinc-400" : undefined}>{item.text}</span>}
      badge={<IssueTypeBadge color="ZINC">{t("checklistItem")}</IssueTypeBadge>}
      onOpen={onOpen}
      meta={
        <>
          <WorkItemMeta>{t("inIssue", { title: item.issue.title })}</WorkItemMeta>
          {item.reminderAt && (
            <WorkItemMeta>
              {t("reminder", {
                time: format.dateTime(new Date(item.reminderAt), { hour: "numeric", minute: "2-digit" }),
              })}
            </WorkItemMeta>
          )}
          {extraMeta}
        </>
      }
    />
  )
}
