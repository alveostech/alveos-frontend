"use client"

import { useState } from "react"
import { ListTodo } from "lucide-react"
import { useTranslations } from "next-intl"
import { Modal } from "@/app/_components/dialog/Modal"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { WorkItemMeta, WorkItemRow } from "@/app/_components/work-item-row/WorkItemRow"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ProjectOverdueItem } from "@/app/_lib/issues/types"

const DAY = 24 * 60 * 60 * 1000
// Rows on the card; "See more" opens them all in a modal.
const PREVIEW_COUNT = 3

type OverdueSectionProps = {
  items: ProjectOverdueItem[]
  /** YYYY-MM-DD key of the current day. */
  today: string
  /** Opens an overdue issue, e.g. in the drawer. */
  onOpenIssue: (issueId: number) => void
}

/** The project's late issues and checklist items, with how many days late each is. A block of the Progress card. */
export const OverdueSection = ({ items, today, onOpenIssue }: OverdueSectionProps) => {
  const t = useTranslations("project.overdue")
  const [allOpen, setAllOpen] = useState(false)

  const daysLate = (due: string) => Math.round((fromDateKey(today).getTime() - fromDateKey(due).getTime()) / DAY)
  const issueCount = items.filter((item) => item.kind === "issue").length

  const rows = (shown: ProjectOverdueItem[]) =>
    shown.map((item) => (
      <li key={`${item.kind}-${item.id}`}>
        <WorkItemRow
          leading={
            item.kind === "issue"
              ? <PriorityBar priority={item.priority} />
              : <ListTodo aria-hidden className="size-4 text-zinc-500 dark:text-zinc-400" />
          }
          title={item.kind === "issue" ? item.title : item.text}
          meta={<WorkItemMeta tone="danger">{t("daysLate", { count: daysLate(item.due) })}</WorkItemMeta>}
          // Closes the modal first, so the issue's drawer isn't hidden behind it.
          onOpen={() => {
            setAllOpen(false)
            onOpenIssue(item.kind === "issue" ? item.id : item.issueId)
          }}
        />
      </li>
    ))

  return (
    <div className="mt-1 flex flex-col gap-3 border-t border-black/8 pt-4 dark:border-white/[.145]">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 className={`text-sm font-semibold ${items.length > 0 ? "text-red-700 dark:text-red-400" : "text-black dark:text-zinc-50"}`}>
          {t("title")}
        </h3>
        {issueCount > 0 && (
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("summary", { issues: issueCount })}</span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <>
          {/* The rows' own side padding lines up with the card's. */}
          <ul className="-mx-3 divide-y divide-black/8 dark:divide-white/[.145]">{rows(items.slice(0, PREVIEW_COUNT))}</ul>
          {items.length > PREVIEW_COUNT && (
            // A text link, right-aligned under the rows, as "Show all activity".
            <button
              type="button"
              onClick={() => setAllOpen(true)}
              className="cursor-pointer self-end text-xs text-zinc-500 hover:text-black hover:underline dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              {t("seeMore", { count: items.length - PREVIEW_COUNT })}
            </button>
          )}
          <Modal open={allOpen} onClose={() => setAllOpen(false)} title={t("title")} size="lg">
            <ul className="-mx-3 divide-y divide-black/8 dark:divide-white/[.145]">{rows(items)}</ul>
          </Modal>
        </>
      )}
    </div>
  )
}

