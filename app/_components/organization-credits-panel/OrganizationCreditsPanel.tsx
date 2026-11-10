"use client"

import { useEffect, useState } from "react"
import { Gift, SlidersHorizontal } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import type { CreditGrant, OrganizationCredits } from "@/app/_lib/staff/credits"
import { AiCreditsMeter } from "@/app/_components/ai-credits-meter/AiCreditsMeter"
import { Button } from "@/app/_components/button/Button"
import { CreditPlanModal } from "@/app/_components/credit-plan-modal/CreditPlanModal"
import { GrantCreditsModal } from "@/app/_components/grant-credits-modal/GrantCreditsModal"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Toast, useToast } from "@/app/_components/toast/Toast"

const CREDITS = { maximumFractionDigits: 2 } as const

/** An organization's AI credits for the staff: this month's use, its plan, and top-ups to give and look back on. */
export const OrganizationCreditsPanel = ({ organizationId }: { organizationId: number }) => {
  const t = useTranslations("organizationCreditsPanel")
  const format = useFormatter()
  const [credits, setCredits] = useState<OrganizationCredits | null>(null)
  const [grants, setGrants] = useState<CreditGrant[]>([])
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [planOpen, setPlanOpen] = useState(false)
  const [grantOpen, setGrantOpen] = useState(false)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      client.organizations.getOrganizationCredits({ handler: { targetOrganizationId: organizationId } }),
      client.staff.listOrganizationCreditGrants({ organizationId, nItems: 10 }),
    ])
      .then(([creditsResponse, grantsResponse]) => {
        if (cancelled) {
          return
        }
        if (creditsResponse.status !== 200 || grantsResponse.status !== 200) {
          setError(true)
          return
        }
        setCredits(creditsResponse.data)
        setGrants(grantsResponse.data.items)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [organizationId, reloadKey])

  const plan = (value: OrganizationCredits) => {
    const monthly = value.monthlyCredits === null ? t("noLimit") : t("monthly", { credits: format.number(value.monthlyCredits) })
    if (!value.overageEnabled) {
      return t("planStop", { monthly })
    }
    return value.overageCapCredits === null
      ? t("planOverageUncapped", { monthly })
      : t("planOverage", { monthly, cap: format.number(value.overageCapCredits) })
  }

  return (
    <ReportCard
      surface="dashboard"
      title={t("title")}
      action={credits && (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" icon={SlidersHorizontal} onClick={() => setPlanOpen(true)}>{t("editPlan")}</Button>
          <Button size="sm" variant="secondary" icon={Gift} onClick={() => setGrantOpen(true)}>{t("grant")}</Button>
        </div>
      )}
    >
      {error && <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>}
      {credits && (
        <div className="flex flex-col gap-5">
          <p className="text-sm text-fg-muted">{plan(credits)}</p>
          <AiCreditsMeter credits={credits} />
          {credits.unpricedCalls > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">{t("unpriced", { count: credits.unpricedCalls })}</p>}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-fg">{t("grants")}</h3>
            {grants.length === 0 ? (
              <p className="text-sm text-fg-muted">{t("noGrants")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-black/8 text-sm dark:divide-line">
                {grants.map((grant) => (
                  <li key={grant.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                    <span className="min-w-0">
                      <span className="font-medium tabular-nums text-fg">{t("grantCredits", { credits: format.number(grant.credits, CREDITS) })}</span>
                      <span className="text-fg-muted"> · {grant.reason}</span>
                    </span>
                    <span className="text-xs text-fg-muted">
                      {format.dateTime(new Date(grant.creationTimestamp), NUMERIC_DATE)} · {grant.author?.name ?? t("deletedAccount")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      {credits && (
        <CreditPlanModal
          open={planOpen}
          onClose={() => setPlanOpen(false)}
          organizationId={organizationId}
          credits={credits}
          onSaved={(updated) => {
            setCredits(updated)
            showToast(t("planSaved"))
          }}
        />
      )}
      <GrantCreditsModal
        open={grantOpen}
        onClose={() => setGrantOpen(false)}
        organizationId={organizationId}
        onGranted={() => {
          setReloadKey((key) => key + 1)
          showToast(t("granted"))
        }}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </ReportCard>
  )
}
