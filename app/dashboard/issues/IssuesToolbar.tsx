"use client"

import { RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { filterIssues } from "@/app/_lib/issues/query"
import { FilterPills } from "./FilterPills"
import { useIssuesPage } from "./issues-context"

export const ISSUES_SEARCH_ID = "issues-search"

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
  /** Whether the query differs from the view's own starting filter. */
  modified: boolean
  onReset: () => void
  /** Number of issues currently shown. */
  count: number
  /** Views that are simple enough hide the quick filters. */
  simple: boolean
}

/** The search bar with its quick filters. */
export const IssuesToolbar = ({ query, onQueryChange, modified, onReset, count, simple }: IssuesToolbarProps) => {
  const t = useTranslations("issues.toolbar")
  const page = useIssuesPage()
  const current = query.trim()

  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBar
          id={ISSUES_SEARCH_ID}
          size="sm"
          shortcut={false}
          className="min-w-60 flex-1 [&_input]:font-mono"
          placeholder={t("placeholder")}
          value={query}
          onChange={onQueryChange}
        />
        <span className="rounded-full border border-black/8 px-2 text-xs text-zinc-500 tabular-nums dark:border-white/[.145]" aria-live="polite">
          {t("count", { count })}
        </span>
        {modified && (
          <Button size="sm" variant="ghost" icon={RotateCcw} onClick={onReset}>
            {t("reset")}
          </Button>
        )}
      </div>

      {!simple && (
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
      )}
    </div>
  )
}
