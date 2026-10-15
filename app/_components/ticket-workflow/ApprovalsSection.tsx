"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BellRing, Check, Smartphone, UserRoundCog, X } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { BOX, DIVIDER, LABEL_TEXT, MUTED_TEXT, OUTLINE_BUTTON, SECTION_TITLE, SUNKEN, TITLE_TEXT } from "@/app/_components/issue-detail/styles"
import { activeDelegation, canDecide, currentLevelIndex, levelDeadlines } from "@/app/_lib/issues/approvals"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import type { ApprovalLevel, ApprovalLevelStatus, Issue } from "@/app/_lib/issues/types"
import { ApprovalDecisionForm } from "./ApprovalDecisionForm"
import { DelegationModal } from "./DelegationModal"
import { useTicketing } from "./use-ticketing"

type ApprovalsSectionProps = {
  issue: Issue
  me: string
  now: number
}

const STATUS_TEXT: Record<ApprovalLevelStatus, string> = {
  waiting: "text-zinc-500 dark:text-[#8b8b95]",
  pending: "text-amber-700 dark:text-[#facc15]",
  approved: "text-emerald-700 dark:text-[#86efac]",
  rejected: "text-red-700 dark:text-[#fca5a5]",
  changes_requested: "text-amber-700 dark:text-[#facc15]",
}

/** A level's state at a glance: ticked, waiting (a dot), not started (dashed) or stopped. */
const LevelIcon = ({ status }: { status: ApprovalLevelStatus }) => {
  const base = "grid size-[22px] shrink-0 place-items-center rounded-full border-2"
  switch (status) {
    case "approved":
      return (
        <span aria-hidden="true" className={`${base} border-emerald-600 bg-emerald-600 text-white dark:border-[#86efac] dark:bg-[#86efac] dark:text-[#141417]`}>
          <Check size={13} strokeWidth={3} />
        </span>
      )
    case "pending":
    case "changes_requested":
      return (
        <span aria-hidden="true" className={`${base} border-amber-500 dark:border-[#facc15]`}>
          <span className="size-2 rounded-full bg-amber-500 dark:bg-[#facc15]" />
        </span>
      )
    case "rejected":
      return (
        <span aria-hidden="true" className={`${base} border-red-600 text-red-600 dark:border-[#7f1d1d] dark:text-[#fca5a5]`}>
          <X size={13} strokeWidth={3} />
        </span>
      )
    case "waiting":
      return <span aria-hidden="true" className={`${base} border-dashed border-black/20 dark:border-[#34343c]`} />
  }
}

/**
 * The approval chain of a ticket: every level with its approvers, what each
 * decided, who stands in for whom, and when the next reminder or escalation
 * fires. Whoever can decide now does it at the bottom.
 */
export const ApprovalsSection = ({ issue, me, now }: ApprovalsSectionProps) => {
  const t = useTranslations("ticket.approvals")
  const format = useFormatter()
  const router = useRouter()
  const { config, delegations } = useTicketing(now)
  const [delegating, setDelegating] = useState(false)

  const chain = issue.ticket.approval
  const live = issue.ticket.stage === "approval" && chain?.status === "pending"
  // Once approved, the decisions live on in the activity; a refusal stays here, it explains where the ticket is.
  if (!chain || (chain.status === "approved" && !live)) {
    return null
  }
  const rule = config.approvalRules.find((item) => item.id === chain.ruleId)
  const check = live ? canDecide(chain, me, issue.ticket.requester, delegations, now) : null
  const headingId = `issue-${issue.id}-approvals`
  const current = currentLevelIndex(chain)
  const shortDate = (ms: number) => format.dateTime(ms, { day: "numeric", month: "short" })

  const policyText = (level: ApprovalLevel) =>
    level.policy === "all"
      ? t("policy.all")
      : level.policy === "any"
        ? t("policy.any")
        : t("policy.quorum", { needed: level.needed, total: level.approvers.length })

  const summary = rule
    ? live && current >= 0
      ? t("summaryLevel", { rule: rule.name, round: chain.round, level: current + 1, total: chain.levels.length })
      : t("summary", { rule: rule.name, round: chain.round })
    : null

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={headingId} className={SECTION_TITLE}>
          {t("title")}
        </h2>
        {summary && <span className={`text-[12.5px] ${LABEL_TEXT}`}>{summary}</span>}
        <Button size="sm" variant="secondary" icon={UserRoundCog} className={`ml-auto h-7! ${OUTLINE_BUTTON}`} onClick={() => setDelegating(true)}>
          {t("delegate")}
        </Button>
      </div>

      <div className={`${BOX} overflow-hidden`}>
        <ol className="flex flex-col">
          {chain.levels.map((level, index) => {
            const deadlines = rule ? levelDeadlines(level, rule) : { reminderAt: null, escalationAt: null }
            return (
              <li key={`${chain.round}-${index}`} className={`flex gap-3 border-t px-4 py-3.5 first:border-0 ${DIVIDER}`}>
                <LevelIcon status={level.status} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className={`font-medium ${TITLE_TEXT}`}>{t("level", { number: index + 1, name: level.name })}</span>
                    <span className={STATUS_TEXT[level.status]}>{t(`levelStatus.${level.status}`)}</span>
                    <span className={`text-[12.5px] ${MUTED_TEXT}`}>{policyText(level)}</span>
                  </div>

                  <ul className={`flex flex-col gap-0.5 text-[12.5px] ${LABEL_TEXT}`}>
                    {level.approvers.map((name) => {
                      const decision = level.decisions.find((item) => (item.onBehalfOf ?? item.approver) === name)
                      const delegation = activeDelegation(delegations, name, now)
                      const parts = [
                        decision
                          ? format.relativeTime(decision.at, now)
                          : level.status === "pending" && level.startedAt !== null
                            ? t("asked", { time: format.relativeTime(level.startedAt, now) })
                            : null,
                        decision?.onBehalfOf ? t("decidedBy", { name: decision.approver }) : null,
                        !decision && delegation
                          ? t("delegatedTo", { name: delegation.to, until: shortDate(delegation.end) })
                          : null,
                        decision?.note ? t("quote", { note: decision.note }) : null,
                      ].filter((part): part is string => !!part)
                      return (
                        <li key={name}>
                          <span className="text-zinc-700 dark:text-zinc-300">{name}</span>
                          {parts.map((part) => (
                            <span key={part}> · {part}</span>
                          ))}
                        </li>
                      )
                    })}
                  </ul>

                  {level.autoApproved && <p className={`text-[12.5px] ${LABEL_TEXT}`}>{t("autoApproved")}</p>}
                  {level.escalatedTo.length > 0 && (
                    <p className="text-[12.5px] text-amber-700 dark:text-[#facc15]">
                      {t("escalatedTo", { names: format.list(level.escalatedTo) })}
                    </p>
                  )}
                  {live && level.status === "pending" && (
                    <div className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] ${LABEL_TEXT}`}>
                      {[
                        deadlines.reminderAt !== null ? t("nextReminder", { time: format.relativeTime(deadlines.reminderAt, now) }) : null,
                        deadlines.escalationAt !== null && rule
                          ? rule.onTimeout === "auto_approve"
                            ? t("autoApprovesAt", { time: format.relativeTime(deadlines.escalationAt, now) })
                            : t("escalatesAt", { time: format.relativeTime(deadlines.escalationAt, now) })
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={BellRing}
                        className={`h-7! ${OUTLINE_BUTTON}`}
                        onClick={() => issuesStore.remind(issue.id, me)}
                      >
                        {t("remindNow")}
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        {check?.ok && (
          <div className={`flex flex-col gap-3 border-t px-4 py-4 ${DIVIDER} ${SUNKEN}`}>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className={`text-sm font-medium ${TITLE_TEXT}`}>{t("yourDecision")}</h3>
              {check.onBehalfOf && <span className={`text-[12.5px] ${LABEL_TEXT}`}>{t("onBehalfOfShort", { name: check.onBehalfOf })}</span>}
              <Button
                size="sm"
                variant="ghost"
                icon={Smartphone}
                className="ml-auto h-7! text-xs! text-zinc-500! dark:text-[#8b8b95]!"
                onClick={() => router.push(`/approve/${issuesStore.approvalLink(issue.id, me)}`)}
              >
                {t("openLink")}
              </Button>
            </div>
            <ApprovalDecisionForm
              id={`issue-${issue.id}-decision`}
              compact
              onDecide={(outcome, note) => issuesStore.decide(issue.id, me, outcome, note).ok}
            />
          </div>
        )}
        {check && !check.ok && check.reason === "selfApproval" && (
          <p className={`border-t px-4 py-3 text-[12.5px] ${DIVIDER} ${SUNKEN} ${LABEL_TEXT}`}>{t("selfApproval")}</p>
        )}
      </div>

      <DelegationModal open={delegating} onClose={() => setDelegating(false)} me={me} now={now} />
    </section>
  )
}
