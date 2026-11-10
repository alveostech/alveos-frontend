"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { type PlatformOrganizationUsage, usdCost } from "@/app/_lib/staff/platform"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { AiUsageBreakdown } from "@/app/_components/ai-usage-breakdown/AiUsageBreakdown"
import { PlatformUsersTable } from "@/app/_components/platform-users-table/PlatformUsersTable"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { StatStrip } from "@/app/_components/stat-strip/StatStrip"

type OrganizationSummary = Awaited<ReturnType<typeof client.organizations.getOrganizationSummary>>["data"]

/** One organization, as the staff sees it: its numbers, its AI cost this month and who spent it, its members. */
const StaffOrganizationPage = ({ params }: PageProps<"/dashboard/staff/organizations/[organizationId]">) => {
  const organizationId = Number(use(params).organizationId)
  const t = useTranslations("staff.organization")
  const format = useFormatter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<"notFound" | "failed" | null>(null)
  const [usage, setUsage] = useState<PlatformOrganizationUsage | null>(null)
  const [summary, setSummary] = useState<OrganizationSummary | null>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.all([
      client.staff.getPlatformOrganizationUsage({ organizationId }),
      client.organizations.getOrganizationSummary({ handler: { targetOrganizationId: organizationId } }),
    ])
      .then(([usageResponse, summaryResponse]) => {
        if (cancelled) {
          return
        }
        if (usageResponse.status === 404) {
          setError("notFound")
          return
        }
        if (usageResponse.status !== 200 || summaryResponse.status !== 200) {
          setError("failed")
          return
        }
        setUsage(usageResponse.data)
        setSummary(summaryResponse.data)
      })
      .catch(() => {
        if (!cancelled) {
          setError("failed")
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [organizationId])

  const back = (
    <Link href="/dashboard/staff/organizations" className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg">
      <ArrowLeft aria-hidden className="size-4" />
      {t("back")}
    </Link>
  )

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p className="text-sm text-red-600 dark:text-red-400">{t(error === "notFound" ? "notFound" : "loadError")}</p>
      </div>
    )
  }

  if (!usage || !summary) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  const cost = (value: number) => format.number(value, usdCost(value))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        {back}
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-fg">{usage.organization.name}</h2>
          <span className="text-sm text-fg-muted">
            {t("since", { date: format.dateTime(new Date(usage.organization.creationTimestamp), NUMERIC_DATE) })}
          </span>
        </div>
      </div>

      <StatStrip
        surface="dashboard"
        items={[
          {
            label: t("stats.members"),
            value: format.number(summary.users),
            footnote: t("stats.membersDetail", { admins: summary.admins, blocked: summary.blocked }),
          },
          { label: t("stats.departments"), value: format.number(summary.departments) },
          { label: t("stats.aiCost"), value: cost(usage.costUsd), footnote: t("stats.calls", { count: usage.calls }) },
        ]}
      />

      <AiUsageBreakdown usage={usage} />

      <ReportCard surface="dashboard" title={t("topUsers")}>
        {usage.byUser.length === 0 ? (
          <p className="text-sm text-fg-muted">{t("noUsers")}</p>
        ) : (
          <ol className="flex flex-col divide-y divide-black/8 dark:divide-line">
            {usage.byUser.map(({ user, calls, costUsd }) => (
              <li key={user.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium text-fg">{user.name}</span>
                  <span className="truncate text-xs text-fg-muted">{user.email}</span>
                </div>
                <span className="shrink-0 tabular-nums text-fg-muted">{t("userCost", { cost: cost(costUsd), calls })}</span>
              </li>
            ))}
          </ol>
        )}
      </ReportCard>

      <section className="flex flex-col gap-3">
        <h3 className="text-card-title font-medium text-fg">{t("members")}</h3>
        <PlatformUsersTable organizationId={organizationId} />
      </section>
    </div>
  )
}

export default StaffOrganizationPage
