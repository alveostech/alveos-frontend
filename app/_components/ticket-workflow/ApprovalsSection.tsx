"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BellRing, Smartphone, TriangleAlert, UserRoundCog } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { NUMERIC_DATE } from "@/i18n/config"
import { Button } from "@/app/_components/button/Button"
import { StatusDot, type StatusDotTone } from "@/app/_components/status-dot/StatusDot"
import { activeDelegation, approvalsGiven, canDecide, levelDeadlines } from "@/app/_lib/issues/approvals"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import type { ApprovalLevel, ApprovalLevelStatus, ApprovalOutcome, Issue } from "@/app/_lib/issues/types"
import { ApprovalDecisionForm } from "./ApprovalDecisionForm"
import { DelegationModal } from "./DelegationModal"
import { useTicketing } from "./use-ticketing"

type ApprovalsSectionProps = {
  issue: Issue
  me: string
  now: number
}

const LEVEL_TONES: Record<ApprovalLevelStatus, StatusDotTone> = {
  waiting: "muted",
  pending: "warning",
  approved: "success",
  rejected: "danger",
  changes_requested: "accent",
}

const OUTCOME_CLASSES: Record<ApprovalOutcome, string> = {
  approved: "text-emerald-700 dark:text-emerald-400",
  rejected: "text-red-700 dark:text-red-400",
  changes_requested: "text-blue-700 dark:text-blue-400",
}

/**
 * The approval chain of a ticket: every level with its approvers, what each
 * decided and how, who stands in for whom, and when the next reminder or
 * escalation fires. Whoever can decide now does it here.
 */
export const ApprovalsSection = ({ issue, me, now }: ApprovalsSectionProps) => {
  const t = useTranslations("ticket.approvals")
  const tOutcome = useTranslations("ticket.outcome")
  const tChannel = useTranslations("ticket.channel")
  const tField = useTranslations("ticket.fieldName")
  const format = useFormatter()
  const router = useRouter()
  const { config, delegations } = useTicketing(now)
  const [delegating, setDelegating] = useState(false)

  const chain = issue.ticket.approval
  if (!chain) {
    return null
  }
  const rule = config.approvalRules.find((item) => item.id === chain.ruleId)
  const live = issue.ticket.stage === "approval" && chain.status === "pending"
  const check = live ? canDecide(chain, me, issue.ticket.requester, delegations, now) : null
  const headingId = `issue-${issue.id}-approvals`

  const policyText = (level: ApprovalLevel) =>
    level.policy === "all"
      ? t("policy.all")
      : level.policy === "any"
        ? t("policy.any")
        : t("policy.quorum", { needed: level.needed, total: level.approvers.length })

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg border border-black/8 px-3 py-2.5 dark:border-white/[.145]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 id={headingId} className="text-sm font-semibold">
          {t("title")}
        </h3>
        {rule && (
          <span className="text-xs text-zinc-600 dark:text-zinc-400">
            {chain.round > 1 ? t("ruleRound", { rule: rule.name, round: chain.round }) : rule.name}
          </span>
        )}
        <Button size="sm" variant="ghost" icon={UserRoundCog} className="ml-auto h-7!" onClick={() => setDelegating(true)}>
          {t("delegate")}
        </Button>
      </div>

      <ol className="flex flex-col gap-3">
        {chain.levels.map((level, index) => {
          const deadlines = rule ? levelDeadlines(level, rule) : { reminderAt: null, escalationAt: null }
          return (
            <li key={`${chain.round}-${index}`} className="flex flex-col gap-1.5 border-t border-black/8 pt-2.5 first:border-0 first:pt-0 dark:border-white/[.145]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-sm font-medium">{t("level", { number: index + 1, name: level.name })}</span>
                <StatusDot tone={LEVEL_TONES[level.status]}>{t(`levelStatus.${level.status}`)}</StatusDot>
                <span className="text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                  {t("progress", { given: approvalsGiven(level), needed: level.needed })} · {policyText(level)}
                </span>
              </div>

              <ul className="flex flex-col gap-1.5">
                {level.approvers.map((name) => {
                  const decision = level.decisions.find((item) => (item.onBehalfOf ?? item.approver) === name)
                  const delegation = activeDelegation(delegations, name, now)
                  return (
                    <li key={name} className="flex flex-col gap-0.5 text-sm">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-medium text-black dark:text-zinc-50">{name}</span>
                        {decision ? (
                          <>
                            <span className={`text-xs font-semibold ${OUTCOME_CLASSES[decision.outcome]}`}>
                              {tOutcome(decision.outcome)}
                            </span>
                            <span className="text-xs text-zinc-600 dark:text-zinc-400">
                              {t("decided", {
                                time: format.relativeTime(decision.at, now),
                                channel: tChannel(decision.channel),
                              })}
                            </span>
                          </>
                        ) : level.status === "pending" && level.startedAt !== null ? (
                          <span className="text-xs text-zinc-600 dark:text-zinc-400">
                            {t("asked", { time: format.relativeTime(level.startedAt, now) })}
                          </span>
                        ) : null}
                      </span>
                      {decision?.onBehalfOf && (
                        <span className="text-xs text-zinc-600 dark:text-zinc-400">{t("decidedBy", { name: decision.approver })}</span>
                      )}
                      {!decision && delegation && (
                        <span className="text-xs text-zinc-600 dark:text-zinc-400">
                          {t("delegatedTo", { name: delegation.to, until: format.dateTime(delegation.end, NUMERIC_DATE) })}
                        </span>
                      )}
                      {decision?.note && (
                        <span className="text-xs text-zinc-700 dark:text-zinc-300">{t("quote", { note: decision.note })}</span>
                      )}
                    </li>
                  )
                })}
              </ul>

              {level.autoApproved && <p className="text-xs text-zinc-600 dark:text-zinc-400">{t("autoApproved")}</p>}
              {level.escalatedTo.length > 0 && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-500">
                  {t("escalatedTo", { names: format.list(level.escalatedTo) })}
                </p>
              )}
              {live && level.status === "pending" && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                  {deadlines.reminderAt !== null && (
                    <span>{t("nextReminder", { time: format.relativeTime(deadlines.reminderAt, now) })}</span>
                  )}
                  {deadlines.escalationAt !== null && rule && (
                    <span>
                      {rule.onTimeout === "auto_approve"
                        ? t("autoApprovesAt", { time: format.relativeTime(deadlines.escalationAt, now) })
                        : t("escalatesAt", { time: format.relativeTime(deadlines.escalationAt, now) })}
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={BellRing}
                    className="h-7!"
                    onClick={() => issuesStore.remind(issue.id, me)}
                  >
                    {t("remindNow")}
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {live && rule && rule.invalidatingFields.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <TriangleAlert size={14} aria-hidden="true" className="mt-px shrink-0" />
          {t("invalidation", { fields: format.list(rule.invalidatingFields.map((field) => tField(field))) })}
        </p>
      )}

      {check?.ok && (
        <div className="flex flex-col gap-3 border-t border-black/8 pt-3 dark:border-white/[.145]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h4 className="text-sm font-semibold">{t("yourDecision")}</h4>
            {check.onBehalfOf && (
              <span className="text-xs text-zinc-600 dark:text-zinc-400">{t("onBehalfOf", { name: check.onBehalfOf })}</span>
            )}
            <Button
              size="sm"
              variant="ghost"
              icon={Smartphone}
              className="ml-auto h-7!"
              onClick={() => router.push(`/approve/${issuesStore.approvalLink(issue.id, me)}`)}
            >
              {t("openLink")}
            </Button>
          </div>
          <ApprovalDecisionForm
            id={`issue-${issue.id}-decision`}
            onDecide={(outcome, note) => issuesStore.decide(issue.id, me, outcome, note).ok}
          />
        </div>
      )}
      {check && !check.ok && check.reason === "selfApproval" && (
        <p className="text-xs text-zinc-600 dark:text-zinc-400">{t("selfApproval")}</p>
      )}

      <DelegationModal open={delegating} onClose={() => setDelegating(false)} me={me} now={now} />
    </section>
  )
}
