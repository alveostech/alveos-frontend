"use client"

import { useState } from "react"
import { Clock, Stamp, UserRound } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { IssueBoard } from "@/app/_components/issue-board/IssueBoard"
import { currentLevelIndex } from "@/app/_lib/issues/approvals"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import type { Issue } from "@/app/_lib/issues/types"
import { PageIssueCard, useIssuesPage } from "../issues-context"
import { OpenedFooter, StatusFooter } from "./card-footers"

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

// Same tinted style as the approval buttons, in neutral tones.
const TAKE_ON_CLASSES =
  "h-7! w-full border-zinc-900/20! bg-zinc-900/10! text-zinc-900! hover:bg-zinc-900/15! dark:border-white/20! dark:bg-white/15! dark:text-zinc-50! dark:hover:bg-white/25!"
const REASSIGN_CLASSES =
  "h-7! w-full border-zinc-500/25! bg-zinc-500/10! text-zinc-600! hover:bg-zinc-500/20! dark:border-zinc-400/20! dark:bg-zinc-400/10! dark:text-zinc-400! dark:hover:bg-zinc-400/20!"

const PendingActions = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.overview")
  const page = useIssuesPage()
  const [reassigning, setReassigning] = useState(false)
  const others = page.meta.team.filter((name) => name !== page.me)

  return (
    // Clicks here act on the issue without opening it.
    <div
      className={reassigning ? "flex flex-wrap items-center gap-1.5" : "grid grid-cols-2 gap-1.5"}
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
            variant="secondary"
            className={TAKE_ON_CLASSES}
            onClick={() => {
              issuesStore.accept(issue.id, page.me)
              page.showToast(t("accepted", { id: issue.id }))
            }}
          >
            {t("accept")}
          </Button>
          <Button size="sm" variant="secondary" className={REASSIGN_CLASSES} onClick={() => setReassigning(true)}>
            {t("reassign")}
          </Button>
        </>
      )}
    </div>
  )
}

/** When the level waiting for a decision opened. */
const approvalSinceOf = (issue: Issue) => {
  const chain = issue.ticket.approval
  const index = chain ? currentLevelIndex(chain) : -1
  return (index >= 0 ? chain?.levels[index].startedAt : null) ?? issue.updatedAt
}

/** Who asked and since when; the due date sits on the right of the card footer. */
const ApprovalFooter = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.overview")
  const format = useFormatter()
  const { now } = useIssuesPage()
  return (
    <>
      <Avatar name={issue.ticket.requester} ring="none" />
      <span className="min-w-0 truncate">{t("requested", { time: format.relativeTime(approvalSinceOf(issue), now) })}</span>
    </>
  )
}

// Tinted colours for this banner only, on top of the secondary button.
const APPROVE_CLASSES =
  "h-7! w-full border-emerald-700/30! bg-emerald-600/15! text-emerald-800! hover:bg-emerald-600/25! dark:border-emerald-400/25! dark:bg-emerald-500/15! dark:text-emerald-300! dark:hover:bg-emerald-500/25!"
const REVIEW_CLASSES =
  "h-7! w-full border-pink-600/30! bg-pink-500/10! text-pink-700! hover:bg-pink-500/20! dark:border-pink-400/25! dark:bg-pink-400/15! dark:text-pink-300! dark:hover:bg-pink-400/25!"

/** Approving is one click; rejecting or asking for changes needs a note, so it happens in the detail. */
const ApprovalActions = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.overview")
  const page = useIssuesPage()
  return (
    // Clicks here act on the issue without opening it.
    <div
      className="grid grid-cols-2 gap-1.5"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <Button
        size="sm"
        variant="secondary"
        className={APPROVE_CLASSES}
        onClick={() => {
          const result = issuesStore.decide(issue.id, page.me, "approved", "")
          page.showToast(result.ok ? t("approvedToast", { id: issue.id }) : t("approveFailed", { id: issue.id }))
        }}
      >
        {t("approveAction")}
      </Button>
      <Button size="sm" variant="secondary" className={REVIEW_CLASSES} onClick={() => page.openIssue(issue.id)}>
        {t("review")}
      </Button>
    </div>
  )
}

/** Three things to look at first: what waits for my approval, new work for me, what was opened today. */
export const OverviewView = ({ issues }: { issues: Issue[] }) => {
  const t = useTranslations("issues.overview")
  const format = useFormatter()
  const page = useIssuesPage()

  const pending = issues
    .filter((issue) => isPendingFor(issue, page.me))
    .sort((a, b) => assignmentOf(b, page.me).at - assignmentOf(a, page.me).at)
  // The longest wait first: someone is blocked on each of these.
  const approve = issues
    .filter((issue) => page.queryContext.awaitingMyApproval?.has(issue.id))
    .sort((a, b) => approvalSinceOf(a) - approvalSinceOf(b))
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
          id: "approve",
          title: t("approve.title"),
          description: t("approve.description"),
          icon: Stamp,
          count: approve.length,
          emptyMessage: t("approve.empty"),
          headerAction: viewAll(() => page.goToView("mine")),
          children: approve.map((issue) => (
            <PageIssueCard key={issue.id} issue={issue} footer={<ApprovalFooter issue={issue} />}>
              <ApprovalActions issue={issue} />
            </PageIssueCard>
          )),
        },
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
