"use client"

import { useState } from "react"
import { Clock, TriangleAlert, UserRound } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { IssueBoard } from "@/app/_components/issue-board/IssueBoard"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import type { Issue } from "@/app/_lib/issues/types"
import { byRecentUpdate } from "@/app/_lib/issues/views"
import { PageIssueCard, useIssuesPage } from "../issues-context"
import { OpenedFooter, StatusFooter, UpdatedFooter } from "./card-footers"

const DAY_MS = 24 * 60 * 60 * 1000

/** Assigned to `me` and not taken on yet. */
export const isPendingFor = (issue: Issue, me: string) =>
  !!me &&
  issue.state === "open" &&
  issue.status !== "done" &&
  issue.assignees.includes(me) &&
  !issue.accepted.includes(me)

/** Who assigned the issue to `me`, and when. */
const assignmentOf = (issue: Issue, me: string) => {
  const entry = [...issue.activity]
    .reverse()
    .find(
      (item) =>
        item.kind === "event" &&
        (item.event.type === "assigned" || item.event.type === "reassigned") &&
        item.event.name === me,
    )
  return entry ? { who: entry.who, at: entry.at } : { who: issue.createdBy, at: issue.createdAt }
}

const PendingActions = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.overview")
  const page = useIssuesPage()
  const [reassigning, setReassigning] = useState(false)
  const others = page.meta.team.filter((name) => name !== page.me)

  return (
    // Clicks here act on the issue without opening it.
    <div
      className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-black/8 pt-2 dark:border-white/[.145]"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {reassigning ? (
        <>
          <span className="text-xs text-zinc-500">{t("reassignTo")}</span>
          {others.map((name) => (
            <Button
              key={name}
              size="sm"
              variant="secondary"
              className="h-7!"
              onClick={() => {
                issuesStore.reassign(issue.id, page.me, name)
                page.showToast(t("reassigned", { id: issue.id, name }))
              }}
            >
              {name}
            </Button>
          ))}
          <Button size="sm" variant="ghost" className="h-7!" onClick={() => setReassigning(false)}>
            {t("cancel")}
          </Button>
        </>
      ) : (
        <>
          <Button
            size="sm"
            className="h-7!"
            onClick={() => {
              issuesStore.accept(issue.id, page.me)
              page.showToast(t("accepted", { id: issue.id }))
            }}
          >
            {t("accept")}
          </Button>
          <Button size="sm" variant="secondary" className="h-7!" onClick={() => setReassigning(true)}>
            {t("reassign")}
          </Button>
        </>
      )}
    </div>
  )
}

/** Three things to look at first: new work for me, urgent issues, what was opened today. */
export const OverviewView = ({ issues }: { issues: Issue[] }) => {
  const t = useTranslations("issues.overview")
  const format = useFormatter()
  const page = useIssuesPage()

  const pending = issues
    .filter((issue) => isPendingFor(issue, page.me))
    .sort((a, b) => assignmentOf(b, page.me).at - assignmentOf(a, page.me).at)
  const urgent = issues.filter((issue) => issue.state === "open" && issue.priority === "urgent").sort(byRecentUpdate)
  const latest = issues
    .filter((issue) => page.now - issue.createdAt <= DAY_MS)
    .sort((a, b) => b.createdAt - a.createdAt)

  const viewAll = (onClick: () => void) => (
    <Button size="sm" variant="ghost" className="h-7! px-2! text-xs!" onClick={onClick}>
      {t("viewAll")}
    </Button>
  )

  return (
    <IssueBoard
      label={t("label")}
      fillHeight
      columns={[
        {
          id: "pending",
          title: t("pending.title"),
          description: t("pending.description"),
          icon: UserRound,
          count: pending.length,
          emptyMessage: t("pending.empty"),
          headerAction: viewAll(() => page.goToView("mine")),
          children: pending.map((issue) => {
            const assignment = assignmentOf(issue, page.me)
            const time = format.relativeTime(assignment.at, page.now)
            return (
              <PageIssueCard
                key={issue.id}
                issue={issue}
                footer={
                  <StatusFooter issue={issue}>
                    {assignment.who && assignment.who !== page.me
                      ? t("assignedBy", { name: assignment.who.split(" ")[0], time })
                      : t("assigned", { time })}
                  </StatusFooter>
                }
              >
                <PendingActions issue={issue} />
              </PageIssueCard>
            )
          }),
        },
        {
          id: "urgent",
          title: t("urgent.title"),
          description: t("urgent.description"),
          icon: TriangleAlert,
          count: urgent.length,
          emptyMessage: t("urgent.empty"),
          headerAction: viewAll(() => page.goToView("team", { segment: "urgent" })),
          children: urgent.map((issue) => (
            <PageIssueCard key={issue.id} issue={issue} footer={<UpdatedFooter issue={issue} />} />
          )),
        },
        {
          id: "latest",
          title: t("latest.title"),
          description: t("latest.description"),
          icon: Clock,
          count: latest.length,
          emptyMessage: t("latest.empty"),
          headerAction: viewAll(() => page.goToView("team", { query: "created:24h", segment: "all" })),
          children: latest.map((issue) => (
            <PageIssueCard key={issue.id} issue={issue} footer={<OpenedFooter issue={issue} withAuthor />} />
          )),
        },
      ]}
    />
  )
}
