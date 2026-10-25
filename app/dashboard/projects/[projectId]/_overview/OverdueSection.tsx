"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { WorkItemMeta, WorkItemRow } from "@/app/_components/work-item-row/WorkItemRow"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ProjectOverdueItem } from "@/app/_lib/issues/types"

const DAY = 24 * 60 * 60 * 1000

type OverdueSectionProps = {
  items: ProjectOverdueItem[]
  /** YYYY-MM-DD key of the current day. */
  today: string
  /** Opens an overdue issue, e.g. in the drawer. */
  onOpenIssue: (issueId: number) => void
}

/** The project's late issues and checklist items, with how many days late each is. */
export const OverdueSection = ({ items, today, onOpenIssue }: OverdueSectionProps) => {
  const t = useTranslations("project.overdue")
  // Ticked locally only, until checklist items can be saved.
  const [checkedIds, setCheckedIds] = useState<ReadonlySet<number>>(new Set())

  const toggle = (id: number, checked: boolean) =>
    setCheckedIds((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })

  const daysLate = (due: string) => Math.round((fromDateKey(today).getTime() - fromDateKey(due).getTime()) / DAY)
  const issueCount = items.filter((item) => item.kind === "issue").length

  return (
    <SectionCard
      title={t("title")}
      tone={items.length > 0 ? "danger" : "default"}
      meta={items.length > 0 && t("summary", { issues: issueCount, checklist: items.length - issueCount })}
    >
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        // The rows' own side padding lines up with the card's.
        <ul className="-mx-3 divide-y divide-black/8 dark:divide-white/[.145]">
          {items.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <WorkItemRow
                leading={
                  item.kind === "issue" ? (
                    <PriorityBar priority={item.priority} />
                  ) : (
                    <Checkbox
                      id={`project-overdue-checklist-${item.id}`}
                      aria-label={t("markDone", { text: item.text })}
                      checked={checkedIds.has(item.id)}
                      onChange={(event) => toggle(item.id, event.target.checked)}
                    />
                  )
                }
                title={item.kind === "issue" ? item.title : item.text}
                badge={<Chip>{item.department.name}</Chip>}
                meta={<WorkItemMeta tone="danger">{t("daysLate", { count: daysLate(item.due) })}</WorkItemMeta>}
                onOpen={item.kind === "issue" ? () => onOpenIssue(item.id) : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
