"use client"

import { Lock } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type { Issue } from "@/app/_lib/issues/types"
import { DIVIDER, LABEL_TEXT, SUNKEN, TITLE_TEXT } from "./styles"

/** What the system records about the ticket, read-only. */
export const SystemInfo = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("issueDetail.system")
  const tType = useTranslations("ticket.type")
  const format = useFormatter()
  const headingId = `issue-${issue.id}-system`

  const rows: [label: string, value: string, mono?: boolean][] = [
    [t("id"), `#${issue.id}`, true],
    [t("workflow"), t("workflowValue", { type: tType(issue.ticket.type), version: issue.ticket.workflowVersion })],
    [t("transfers"), String(issue.ticket.transfers), true],
    [
      t("created"),
      t("createdValue", {
        date: format.dateTime(issue.createdAt, { dateStyle: "medium", timeStyle: "short" }),
        name: issue.createdBy,
      }),
    ],
    [t("updated"), format.relativeTime(issue.updatedAt, now)],
  ]

  return (
    <section aria-labelledby={headingId} className={`rounded-xl border p-4 ${DIVIDER} ${SUNKEN} dark:border-[#26262c]`}>
      <h2 id={headingId} className={`mb-3 flex items-center gap-1.5 text-sm font-medium ${TITLE_TEXT}`}>
        <Lock size={13} aria-hidden="true" className="text-zinc-400 dark:text-[#6b6b74]" />
        {t("title")}
      </h2>
      <dl className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-1 gap-y-1.5 text-[12.5px]">
        {rows.map(([label, value, mono]) => (
          <div key={label} className="contents">
            <dt className={LABEL_TEXT}>{label}</dt>
            <dd className={`truncate text-zinc-700 dark:text-zinc-300 ${mono ? "font-mono" : ""}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
