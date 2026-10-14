"use client"

import type { ReactNode } from "react"
import { MousePointerClick } from "lucide-react"
import { useTranslations } from "next-intl"
import { IssueBoard, type IssueBoardColumn } from "@/app/_components/issue-board/IssueBoard"
import { IssueDetail } from "@/app/_components/issue-detail/IssueDetail"
import type { Issue } from "@/app/_lib/issues/types"
import { PageIssueCard, useIssuesPage } from "../issues-context"

type SplitViewProps = {
  column: Omit<IssueBoardColumn, "children" | "count">
  /** Already sorted. */
  issues: Issue[]
  footerFor: (issue: Issue) => ReactNode
  /** On wide screens the detail opens beside the list instead of in the drawer. */
  paneActive: boolean
  onQuickAdd?: (title: string) => void
  onDeleted: (snapshot: Issue) => void
}

/** A list on the left and, on wide screens, the selected issue on the right — like an inbox. */
export const SplitView = ({ column, issues, footerFor, paneActive, onQuickAdd, onDeleted }: SplitViewProps) => {
  const t = useTranslations("issues.split")
  const page = useIssuesPage()
  const selected = paneActive ? issues.find((issue) => issue.id === page.openIssueId) : undefined

  return (
    <div className="grid gap-3 lg:grid-cols-[22.5rem_minmax(0,1fr)]">
      <IssueBoard
        label={column.title}
        fillHeight
        columns={[
          {
            ...column,
            count: issues.length,
            children: issues.map((issue) => (
              <PageIssueCard key={issue.id} issue={issue} footer={footerFor(issue)} />
            )),
          },
        ]}
        onQuickAdd={onQuickAdd ? (_, title) => onQuickAdd(title) : undefined}
      />
      {paneActive && (
        <section
          aria-label={t("detailLabel")}
          className="relative min-w-0 self-start rounded-xl border border-black/8 bg-white p-5 lg:h-[calc(100dvh-var(--board-top)-2rem)] lg:overflow-y-auto dark:border-white/[.145] dark:bg-zinc-950"
        >
          {selected ? (
            <IssueDetail
              key={selected.id}
              issue={selected}
              issues={page.issues}
              meta={page.meta}
              me={page.me}
              now={page.now}
              starred={page.stars.has(selected.id)}
              onToggleStar={() => page.toggleStar(selected.id)}
              viewers={page.viewersOf(selected.id)}
              onOpenIssue={page.openIssue}
              onDeleted={onDeleted}
              onClose={page.closeIssue}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center text-sm text-zinc-500">
              <MousePointerClick size={20} aria-hidden="true" />
              {t("pickOne")}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
