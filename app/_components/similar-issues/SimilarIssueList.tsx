"use client"

import Link from "next/link"
import { CheckCircle2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import type { SimilarIssue } from "@/app/_lib/issues/types"

type SimilarIssueListProps = {
  items: SimilarIssue[]
  /** Opens them in a new tab, e.g. from a form whose draft must survive. */
  newTab?: boolean
}

/**
 * Issues found similar to another (or to one being written): key, title and
 * where they stand. Solved ones say so, as they're the ones worth reading.
 */
export const SimilarIssueList = ({ items, newTab = false }: SimilarIssueListProps) => {
  const t = useTranslations("similarIssues")
  return (
    <ul className="flex flex-col gap-2">
      {items.map((issue) => (
        <li key={issue.id} className="flex min-w-0 items-center gap-2 text-sm">
          <span className="shrink-0 font-mono text-xs text-zinc-500 dark:text-zinc-400">{issue.key}</span>
          <Link
            href={`/dashboard/issues/${issue.id}`}
            {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="min-w-0 flex-1 truncate font-medium text-black hover:underline dark:text-zinc-50"
          >
            {issue.title}
          </Link>
          {issue.status.kind === "DONE" ? (
            <Chip tone="accent">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              {t("solved")}
            </Chip>
          ) : (
            // the department's own status name: data, not translated
            <Chip>{issue.status.name}</Chip>
          )}
        </li>
      ))}
    </ul>
  )
}
