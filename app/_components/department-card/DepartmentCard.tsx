"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { Users } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { useDepartmentCreator } from "@/app/_lib/issues/use-department-creator"
import { useDepartmentDescription } from "@/app/_lib/issues/use-department-description"
import { useDepartmentHealth } from "@/app/_lib/issues/use-department-health"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { CreatedFooter } from "@/app/_components/created-footer/CreatedFooter"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { useMyDepartments } from "@/app/_hooks/use-my-departments"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"

// Below this share of SLA clocks on time, the figure turns amber.
const SLA_TARGET = 95

type Tone = "warning" | "danger" | "success"

const TONE_CLASSES: Record<Tone, string> = {
  danger: "text-red-600 dark:text-red-400",
  warning: "text-amber-700 dark:text-amber-400",
  success: "text-green-700 dark:text-green-400",
}

type DepartmentCardProps = {
  departmentId: number
  name: string
  /** Left out when the user can't open the department: the card is then not a link. */
  href?: string
  /** Left out when the user can't read the department's members: the admins and members rows are hidden. */
  adminNames?: string[]
  /** Everyone in the department, admins included. */
  memberCount?: number
  /** ISO date-time the department was created. */
  createdAt: string
  /** A control in the top-right corner, above the card's link — e.g. an actions `Menu`. */
  action?: ReactNode
}

const Stat = ({ label, value, tone }: { label: string, value: ReactNode, tone?: Tone }) => (
  <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-black/[.03] px-3 py-2.5 dark:bg-white/[.05]">
    <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{label}</span>
    <span className={`text-xl font-medium tabular-nums ${tone ? TONE_CLASSES[tone] : "text-black dark:text-zinc-50"}`}>
      {value}
    </span>
  </div>
)

const Row = ({ label, children }: { label: string, children: ReactNode }) => (
  <div className="flex items-start gap-3 text-sm">
    <span className="w-24 shrink-0 pt-0.5 text-zinc-500 dark:text-zinc-400">{label}</span>
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-zinc-800 dark:text-zinc-200">{children}</div>
  </div>
)

/**
 * A department in the organization's overview: the user's role in it, its numbers (open, SLA, breaches),
 * its statuses and types, and who runs it. The whole card links to the department
 * when given an `href`.
 */
export const DepartmentCard = ({ departmentId, name, href, adminNames, memberCount, createdAt, action }: DepartmentCardProps) => {
  const t = useTranslations("departmentCard")
  const tRoles = useTranslations("common.roles")
  // None when the user sees the department without being in it, e.g. as an org admin.
  const myRole = useMyDepartments().find(({ id }) => id === departmentId)?.role
  const format = useFormatter()
  const { description } = useDepartmentDescription(departmentId)
  const creator = useDepartmentCreator(departmentId)
  const health = useDepartmentHealth(departmentId)
  const { statuses } = useDepartmentStatuses(departmentId)
  const { issueTypes } = useDepartmentIssueTypes(departmentId)
  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)

  return (
    // The yellow top edge stays put on hover and focus; only the other sides darken.
    <article data-panel className="group relative flex h-full flex-col gap-4 rounded-xl border border-t-4 border-black/8 border-t-accent-line bg-white p-4 transition-colors focus-within:border-black/25 focus-within:border-t-accent-line hover:border-black/25 hover:border-t-accent-line dark:border-white/[.145] dark:border-t-[#f6e04a] dark:bg-black dark:focus-within:border-white/30 dark:focus-within:border-t-[#f6e04a] dark:hover:border-white/30 dark:hover:border-t-[#f6e04a]">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
        >
          <Users className="size-5" />
        </span>
        {/* The user's role follows the name; a long name truncates before it. */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {href ? (
            // Stretched over the whole card, so the card is one big link.
            <Link
              href={href}
              className="min-w-0 truncate text-base font-semibold text-black outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-black dark:text-zinc-50 dark:focus-visible:after:outline-zinc-50"
            >
              {name}
            </Link>
          ) : (
            <span className="min-w-0 truncate text-base font-semibold text-black dark:text-zinc-50">{name}</span>
          )}
          {/* Raised next to the name like an exponent, as on the department's Settings tab. */}
          {myRole && (
            <span
              className={`-ml-1 shrink-0 -translate-y-1.5 self-start rounded-full px-1.5 text-[10px] leading-4 font-medium whitespace-nowrap ${
                myRole === "ADMIN"
                  ? "bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300"
                  : "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
              }`}
            >
              {tRoles(myRole)}
            </span>
          )}
        </div>
        {action && <span className="relative z-10 -my-1 -mr-2 flex">{action}</span>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label={t("open")} value={health ? format.number(health.open) : t("noSla")} />
        <Stat
          label={t("slaOnTime")}
          value={!health || health.slaOnTime === null ? t("noSla") : t("percent", { value: health.slaOnTime })}
          tone={!health || health.slaOnTime === null ? undefined : health.slaOnTime < SLA_TARGET ? "warning" : "success"}
        />
        <Stat
          label={t("breached")}
          value={health ? format.number(health.breached) : t("noSla")}
          tone={health && health.breached > 0 ? "danger" : undefined}
        />
      </div>

      {description && (
        <p className="line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
      )}

      <ul className="flex flex-wrap gap-1.5">
        {statuses.map((status) => (
          <li
            key={status.id}
            className="inline-flex items-center gap-1.5 rounded-md bg-black/[.04] px-2 py-1 text-xs text-zinc-700 dark:bg-white/[.07] dark:text-zinc-300"
          >
            <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[status.kind]}`} />
            {status.name}
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2.5 border-t border-black/8 pt-3 dark:border-white/[.145]">
        <Row label={t("types")}>
          {activeTypes.length > 0
            ? activeTypes.map((issueType) => (
              <IssueTypeBadge key={issueType.id} color={issueType.color}>{issueType.name}</IssueTypeBadge>
            ))
            : <span className="text-zinc-500 dark:text-zinc-600">{t("noTypes")}</span>}
        </Row>
        {adminNames && (
          <Row label={t("admins")}>
            {adminNames.length > 0
              ? format.list(adminNames)
              : <span className="text-zinc-500 dark:text-zinc-600">{t("noAdmins")}</span>}
          </Row>
        )}
        {memberCount !== undefined && (
          <Row label={t("members")}>
            {memberCount > 0
              ? t("memberCount", { count: memberCount })
              : <span className="text-zinc-500 dark:text-zinc-600">{t("noMembers")}</span>}
          </Row>
        )}
      </div>

      <CreatedFooter createdAt={new Date(createdAt)} creator={creator} />
    </article>
  )
}
