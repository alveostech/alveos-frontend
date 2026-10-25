"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { CalendarDays, Globe, Layers, Users, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { NUMERIC_DATE } from "@/i18n/config"
import { useDepartmentHealth, type DepartmentHealth } from "@/app/_lib/issues/use-department-health"

// Below this share of SLA clocks on time, the figure turns amber.
const SLA_TARGET = 95

const HEALTH_CLASSES: Record<DepartmentHealth, string> = {
  atRisk: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  onTrack: "bg-green-50 text-green-800 dark:bg-green-500/15 dark:text-green-300",
}

type DepartmentCardProps = {
  departmentId: number
  name: string
  href: string
  memberCount: number
  adminNames: string[]
  /** ISO date-time the department was created. */
  createdAt: string
  /** A control in the top-right corner, above the card's link — e.g. an actions `Menu`. */
  action?: ReactNode
}

const Metric = ({ label, value, tone }: { label: string, value: ReactNode, tone?: "warning" | "danger" | "success" }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-sm text-zinc-700 dark:text-zinc-300">{label}</span>
    <span
      className={`text-2xl font-light tabular-nums ${
        tone === "danger"
          ? "text-red-600 dark:text-red-400"
          : tone === "warning"
            ? "text-amber-600 dark:text-amber-400"
            : tone === "success"
              ? "text-green-600 dark:text-green-400"
              : "text-black dark:text-zinc-50"
      }`}
    >
      {value}
    </span>
  </div>
)

const Fact = ({ icon: Icon, label, children }: { icon: LucideIcon, label: string, children: ReactNode }) => (
  <div className="flex items-start gap-2.5 text-sm">
    <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
    <span className="w-24 shrink-0 text-zinc-500 dark:text-zinc-400">{label}</span>
    <span className="min-w-0 text-zinc-800 dark:text-zinc-200">{children}</span>
  </div>
)

/**
 * A department in the organization's overview: its health (SLA, breaches,
 * triage) and who runs it. The whole card links to the department.
 */
export const DepartmentCard = ({ departmentId, name, href, memberCount, adminNames, createdAt, action }: DepartmentCardProps) => {
  const t = useTranslations("departmentCard")
  const format = useFormatter()
  const health = useDepartmentHealth(departmentId)

  return (
    <article className="relative flex h-full flex-col rounded-xl border border-black/8 bg-white transition-colors focus-within:border-black/25 hover:border-black/25 dark:border-white/[.145] dark:bg-black dark:focus-within:border-white/30 dark:hover:border-white/30">
      <div className="flex items-center gap-2 border-b border-black/8 px-4 py-3 dark:border-white/[.145]">
        {/* Stretched over the whole card, so the card is one big link. */}
        <Link
          href={href}
          className="min-w-0 flex-1 truncate font-semibold text-black outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-black dark:text-zinc-50 dark:focus-visible:after:outline-zinc-50"
        >
          {name}
        </Link>
        {health && (
          <span className={`rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${HEALTH_CLASSES[health.health]}`}>
            {t(`health.${health.health}`)}
          </span>
        )}
        {action && <span className="relative z-10 -my-1 -mr-2 flex">{action}</span>}
      </div>

      <div className="flex flex-col gap-3 border-b border-black/8 px-4 py-3 dark:border-white/[.145]">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">{t("members", { count: memberCount })}</span>
          {health && <span className="font-medium text-black dark:text-zinc-50">{t("open", { count: health.open })}</span>}
        </div>
        {health && (
          <>
            <Metric
              label={t("slaOnTime")}
              value={health.slaOnTime === null ? t("noSla") : t("percent", { value: health.slaOnTime })}
              tone={health.slaOnTime === null ? undefined : health.slaOnTime < SLA_TARGET ? "warning" : "success"}
            />
            <Metric label={t("breached")} value={format.number(health.breached)} tone={health.breached > 0 ? "danger" : undefined} />
            <Metric label={t("needsTriage")} value={format.number(health.needsTriage)} tone={health.needsTriage > 0 ? "warning" : undefined} />
          </>
        )}
      </div>

      <div className="flex flex-col gap-2 px-4 py-3">
        <Fact icon={Users} label={t("admins")}>
          {adminNames.length > 0 ? format.list(adminNames) : <span className="text-zinc-400 dark:text-zinc-600">{t("noAdmins")}</span>}
        </Fact>
        <Fact icon={Layers} label={t("types")}>
          {health && health.typeNames.length > 0 ? format.list(health.typeNames) : <span className="text-zinc-400 dark:text-zinc-600">{t("noTypes")}</span>}
        </Fact>
        {/* no public pages backend yet, so no department has a published page */}
        <Fact icon={Globe} label={t("publicPage")}>
          <span className="text-zinc-400 dark:text-zinc-600">{t("publicPageNotSetUp")}</span>
        </Fact>
        <Fact icon={CalendarDays} label={t("created")}>
          {format.dateTime(new Date(createdAt), NUMERIC_DATE)}
        </Fact>
      </div>
    </article>
  )
}
