"use client"

import { useTranslations } from "next-intl"
import { filterIssues } from "@/app/_lib/issues/query"
import { FilterPills } from "./FilterPills"
import { useIssuesPage } from "./issues-context"

const QUICK_FILTERS = [
  { key: "all", query: "" },
  { key: "starred", query: "is:starred" },
  { key: "createdByMe", query: "author:@me" },
  { key: "assignedToMe", query: "assignee:@me" },
  { key: "urgent", query: "priority:urgent is:open" },
  { key: "noEstimate", query: "no:effort is:open" },
  { key: "overdue", query: "due:overdue is:open" },
] as const

type IssuesToolbarProps = {
  query: string
  onQueryChange: (query: string) => void
}

/** The quick filters: one click narrows the view, a second click clears it. */
export const IssuesToolbar = ({ query, onQueryChange }: IssuesToolbarProps) => {
  const t = useTranslations("issues.toolbar")
  const page = useIssuesPage()
  const current = query.trim()

  return (
    <FilterPills
      label={t("quickLabel")}
      items={QUICK_FILTERS.map((filter) => ({
        value: filter.key,
        label: t(`quick.${filter.key}`),
        count: filterIssues(page.issues, filter.query, page.queryContext).length,
        alert: filter.key === "urgent",
      }))}
      value={QUICK_FILTERS.find((filter) => filter.query === current)?.key ?? null}
      onChange={(key) => {
        const filter = QUICK_FILTERS.find((item) => item.key === key)
        onQueryChange(!filter || filter.query === current ? "" : filter.query)
      }}
    />
  )
}
