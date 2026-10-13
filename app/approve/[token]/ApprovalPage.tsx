"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { CircleCheck, CircleSlash } from "lucide-react"
import { useFormatter, useNow, useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Logo } from "@/app/_components/logo/Logo"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { ApprovalDecisionForm } from "@/app/_components/ticket-workflow/ApprovalDecisionForm"
import { TicketTypeLabel } from "@/app/_components/ticket-workflow/TicketBadges"
import { canDecide, checkToken, currentLevelIndex } from "@/app/_lib/issues/approvals"
import { issuesStore, useIssuesState } from "@/app/_lib/issues/issues-store"
import type { ApprovalOutcome } from "@/app/_lib/issues/types"

const Card = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-3 rounded-xl border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-zinc-950">
    {children}
  </div>
)

const Notice = ({ tone, children }: { tone: "done" | "invalid", children: ReactNode }) => (
  <Card>
    <p role="status" className="flex items-start gap-2 text-sm font-medium">
      {tone === "done" ? (
        <CircleCheck size={18} aria-hidden="true" className="mt-px shrink-0 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <CircleSlash size={18} aria-hidden="true" className="mt-px shrink-0 text-zinc-500" />
      )}
      {children}
    </p>
  </Card>
)

/**
 * What an approver sees after tapping the link in a notification: the request
 * in a few lines and the three answers, laid out for a phone. The link is
 * personal, works once and expires.
 */
export const ApprovalPage = ({ token }: { token: string }) => {
  const t = useTranslations("approvalPage")
  const tOutcome = useTranslations("ticket.outcome")
  const format = useFormatter()
  const { user } = useSession()
  const me = user?.name || user?.email || ""
  const state = useIssuesState()
  const now = useNow({ updateInterval: 60_000 }).getTime()
  const [done, setDone] = useState<ApprovalOutcome | null>(null)
  const showSkeleton = useDelayedFlag(!state.ready, 1000)

  useEffect(() => {
    if (me) {
      issuesStore.seed(me)
    }
  }, [me])

  const check = checkToken(state.ticketing.tokens, token, now)
  const issue = check.ok ? state.issues.find((item) => item.id === check.record.issueId) : undefined
  const chain = issue?.ticket.approval ?? null
  const level = chain ? chain.levels[currentLevelIndex(chain)] : undefined
  const decision =
    check.ok && issue && issue.ticket.stage === "approval"
      ? canDecide(chain, check.record.approver, issue.ticket.requester, state.ticketing.delegations, now)
      : null
  const given = (chain?.levels ?? []).flatMap((item) =>
    item.decisions.filter((entry) => entry.outcome === "approved").map((entry) => ({ ...entry, level: item.name })),
  )

  const body = () => {
    if (done) {
      return <Notice tone="done">{t(`done.${done}`)}</Notice>
    }
    if (!state.ready) {
      return showSkeleton ? <Skeleton count={4} /> : null
    }
    if (!check.ok) {
      return <Notice tone="invalid">{t(`invalid.${check.reason}`)}</Notice>
    }
    if (!issue || !level || !decision?.ok) {
      return <Notice tone="invalid">{t("notNeeded")}</Notice>
    }
    return (
      <>
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-zinc-500">#{issue.id}</span>
            <TicketTypeLabel type={issue.ticket.type} />
          </div>
          <h2 className="text-lg leading-snug font-semibold">{issue.title}</h2>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-zinc-600 dark:text-zinc-400">{t("requester")}</dt>
            <dd className="font-medium">{issue.ticket.requester}</dd>
            {issue.ticket.amount !== null && (
              <>
                <dt className="text-zinc-600 dark:text-zinc-400">{t("amount")}</dt>
                <dd className="font-medium tabular-nums">
                  {format.number(issue.ticket.amount, { style: "currency", currency: "EUR" })}
                </dd>
              </>
            )}
            <dt className="text-zinc-600 dark:text-zinc-400">{t("yourRole")}</dt>
            <dd className="font-medium">
              {decision.onBehalfOf ? t("roleFor", { level: level.name, name: decision.onBehalfOf }) : level.name}
            </dd>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold">{t("given")}</h2>
          {given.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("noneGiven")}</p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-sm">
              {given.map((entry) => (
                <li key={`${entry.level}-${entry.approver}`} className="flex flex-col">
                  <span>
                    <span className="font-medium">{entry.approver}</span>{" "}
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{tOutcome(entry.outcome)}</span>
                  </span>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">
                    {t("givenAt", { level: entry.level, time: format.relativeTime(entry.at, now) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <ApprovalDecisionForm
            id="approval-page"
            stacked
            onDecide={(outcome, note) => {
              const accepted = issuesStore.decideWithLink(token, outcome, note).ok
              if (accepted) {
                setDone(outcome)
              }
              return accepted
            }}
          />
        </Card>

        <p className="text-center text-xs text-zinc-600 dark:text-zinc-400">
          {t("expires", { date: format.dateTime(check.record.expiresAt, { dateStyle: "medium", timeStyle: "short" }) })}
        </p>
        <Link
          href={`/dashboard/issues?issue=${issue.id}`}
          className="self-center rounded px-2 py-1 text-sm font-medium text-blue-700 underline underline-offset-2 dark:text-blue-400"
        >
          {t("openTicket")}
        </Link>
      </>
    )
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans text-black dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <Logo href="/dashboard" />
          <h1 className="text-sm font-semibold">{t("title")}</h1>
        </div>
        {body()}
      </main>
    </div>
  )
}
