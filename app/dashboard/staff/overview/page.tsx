"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { type PlatformAiUsage, type PlatformOverview, usdCost } from "@/app/_lib/staff/platform"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { AiUsageBreakdown } from "@/app/_components/ai-usage-breakdown/AiUsageBreakdown"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { StatStrip } from "@/app/_components/stat-strip/StatStrip"

/** The platform at a glance: organizations, people, activity, and what AI cost this month. */
const StaffOverviewPage = () => {
  const t = useTranslations("staff.overview")
  const format = useFormatter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [overview, setOverview] = useState<PlatformOverview | null>(null)
  const [usage, setUsage] = useState<PlatformAiUsage | null>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.all([client.staff.getPlatformOverview({}), client.staff.getPlatformAiUsage({})])
      .then(([overviewResponse, usageResponse]) => {
        if (cancelled) {
          return
        }
        if (overviewResponse.status !== 200 || usageResponse.status !== 200) {
          setError(true)
          return
        }
        setOverview(overviewResponse.data)
        setUsage(usageResponse.data)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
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
  }, [])

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  if (!overview || !usage) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  const cost = (value: number) => format.number(value, usdCost(value))
  const { users, aiCost } = overview

  return (
    <div className="flex flex-col gap-5">
      <StatStrip
        surface="dashboard"
        items={[
          {
            label: t("stats.organizations"),
            value: format.number(overview.organizations),
            footnote: overview.blockedOrganizations > 0 ? t("stats.blockedOrganizations", { count: overview.blockedOrganizations }) : undefined,
          },
          {
            label: t("stats.users"),
            value: format.number(users.total),
            footnote: t("stats.usersDetail", { staff: users.staff, pending: users.pending, blocked: users.blocked }),
          },
          {
            label: t("stats.active"),
            value: format.number(users.active7Days),
            footnote: t("stats.active30", { count: users.active30Days }),
          },
          {
            label: t("stats.aiCost"),
            value: cost(aiCost.thisMonthUsd),
            footnote: t("stats.lastMonth", { cost: cost(aiCost.lastMonthUsd) }),
          },
        ]}
      />

      <AiUsageBreakdown usage={usage} />

      <ReportCard surface="dashboard" title={t("topOrganizations")}>
        {usage.byOrganization.length === 0 ? (
          <p className="text-sm text-fg-muted">{t("noUsage")}</p>
        ) : (
          <ol className="flex flex-col divide-y divide-black/8 dark:divide-line">
            {usage.byOrganization.map(({ organization, calls, costUsd }) => (
              <li key={organization.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <Link href={`/dashboard/staff/organizations/${organization.id}`} className="min-w-0 truncate font-medium text-fg hover:underline">
                  {organization.name}
                </Link>
                <span className="shrink-0 tabular-nums text-fg-muted">
                  {t("orgCost", { cost: cost(costUsd), calls })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </ReportCard>
    </div>
  )
}

export default StaffOverviewPage
