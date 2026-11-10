"use client"

import { useEffect, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { ArrowDownToLine, CreditCard, Info } from "lucide-react"
import { NUMERIC_DATE } from "@/i18n/config"
import { AiCreditsMeter } from "@/app/_components/ai-credits-meter/AiCreditsMeter"
import { Button } from "@/app/_components/button/Button"
import { Chip, type ChipTone } from "@/app/_components/chip/Chip"
import { PlanCard } from "@/app/_components/plan-card/PlanCard"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { UsageMeter } from "@/app/_components/usage-meter/UsageMeter"
import type { OrganizationCredits } from "@/app/_lib/staff/credits"
import { useSession } from "@/app/_providers/session-provider"
import {
  BILLING_DETAILS,
  CURRENCY,
  INVOICES,
  PAYMENT_METHOD,
  PLANS,
  SUBSCRIPTION,
  type Invoice,
  type InvoiceStatus,
  type SubscriptionStatus,
} from "./billing-data"

// The mock's dates are calendar days: format them in UTC so they never shift a day.
const DATE = { ...NUMERIC_DATE, timeZone: "UTC" }

const STATUS_TONES: Record<SubscriptionStatus, ChipTone> = {
  ACTIVE: "accent",
  PAST_DUE: "warning",
  CANCELED: "default",
}

const INVOICE_STATUS_TONES: Record<InvoiceStatus, ChipTone> = {
  PAID: "default",
  OPEN: "accent",
}

/**
 * Billing mockup: every figure comes from `billing-data.ts` and every action is a placeholder, until billing
 * exists in the API — except the AI credits, which are the organization's real ones.
 */
export const Billing = () => {
  const t = useTranslations("billing")
  const format = useFormatter()
  const { activeOrganizationId } = useSession()
  const [credits, setCredits] = useState<OrganizationCredits | null>(null)

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }
    let cancelled = false
    // admins only: someone else sees the seats without the credits
    void client.organizations.getOrganizationCredits({ handler: { targetOrganizationId: activeOrganizationId } })
      .then(({ status, data }) => {
        if (!cancelled && status === 200) {
          setCredits(data)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [activeOrganizationId])

  const money = (amount: number, wholeEuros = false) =>
    format.number(amount, {
      style: "currency",
      currency: CURRENCY,
      ...(wholeEuros && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
    })
  const date = (value: string) => format.dateTime(new Date(value), DATE)

  const currentPlan = PLANS.find((plan) => plan.id === SUBSCRIPTION.planId)
  const pricePerSeat = currentPlan?.pricePerSeat ?? 0

  const invoiceColumns: TableColumn<Invoice>[] = [
    {
      key: "number",
      header: t("invoices.columns.number"),
      accessor: (invoice) => (
        <span className="font-medium text-black dark:text-zinc-50">{invoice.number}</span>
      ),
    },
    { key: "issuedOn", header: t("invoices.columns.issuedOn"), accessor: (invoice) => date(invoice.issuedOn) },
    {
      key: "amount",
      header: t("invoices.columns.amount"),
      accessor: (invoice) => <span className="tabular-nums">{money(invoice.amount)}</span>,
    },
    {
      key: "status",
      header: t("invoices.columns.status"),
      accessor: (invoice) => (
        <Chip tone={INVOICE_STATUS_TONES[invoice.status]}>{t(`invoiceStatus.${invoice.status}`)}</Chip>
      ),
    },
    {
      key: "actions",
      header: "",
      accessor: (invoice) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            square
            icon={ArrowDownToLine}
            aria-label={t("invoices.download", { number: invoice.number })}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("intro")}</p>
        <p className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500">
          <Info size={14} className="shrink-0" aria-hidden="true" />
          {t("previewNotice")}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ReportCard
          title={t("currentPlan.title")}
          description={t("currentPlan.description")}
          action={
            <Chip tone={STATUS_TONES[SUBSCRIPTION.status]}>{t(`status.${SUBSCRIPTION.status}`)}</Chip>
          }
        >
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-2xl font-semibold text-black dark:text-zinc-50">
                {t(`plans.names.${SUBSCRIPTION.planId}`)}
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {t("currentPlan.price", { price: money(pricePerSeat, true) })}
                {" · "}
                {t("currentPlan.seats", { count: SUBSCRIPTION.seats })}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">{t("currentPlan.renewsOn")}</dt>
                <dd className="mt-0.5 font-medium text-black dark:text-zinc-50">{date(SUBSCRIPTION.renewsOn)}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">{t("currentPlan.nextInvoice")}</dt>
                <dd className="mt-0.5 font-medium text-black tabular-nums dark:text-zinc-50">
                  {money(SUBSCRIPTION.seats * pricePerSeat)}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary">{t("currentPlan.changePlan")}</Button>
              <Button size="sm" variant="ghost">{t("currentPlan.cancel")}</Button>
            </div>
          </div>
        </ReportCard>

        <ReportCard title={t("usage.title")}>
          <div className="flex flex-col gap-6">
            <UsageMeter
              label={t("usage.seats")}
              used={SUBSCRIPTION.seatsUsed}
              limit={SUBSCRIPTION.seats}
              value={t("usage.seatsValue", {
                used: format.number(SUBSCRIPTION.seatsUsed),
                limit: format.number(SUBSCRIPTION.seats),
              })}
              caption={t("usage.seatsCaption", { count: SUBSCRIPTION.seats - SUBSCRIPTION.seatsUsed })}
            />
            {credits && <AiCreditsMeter credits={credits} />}
          </div>
        </ReportCard>
      </div>

      <section aria-labelledby="billing-plans-title" className="flex flex-col gap-3">
        <div>
          <h2 id="billing-plans-title" className="text-sm font-semibold text-black dark:text-zinc-50">
            {t("plans.title")}
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t("plans.description")}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => {
            const current = plan.id === SUBSCRIPTION.planId
            const name = t(`plans.names.${plan.id}`)
            return (
              <PlanCard
                key={plan.id}
                name={name}
                description={t(`plans.descriptions.${plan.id}`)}
                price={plan.pricePerSeat === null ? t("plans.customPrice") : money(plan.pricePerSeat, true)}
                priceCaption={plan.pricePerSeat === null ? undefined : t("plans.perSeat")}
                features={plan.features.map((feature) => t(`features.${feature}`))}
                current={current}
                badge={current && <Chip tone="solid">{t("plans.current")}</Chip>}
                action={
                  !current && (
                    <Button size="sm" variant="secondary" className="w-full">
                      {plan.pricePerSeat === null ? t("plans.contactSales") : t("plans.choose", { name })}
                    </Button>
                  )
                }
              />
            )
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ReportCard
          title={t("paymentMethod.title")}
          action={<Button size="sm" variant="secondary">{t("paymentMethod.update")}</Button>}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-black/8 dark:border-white/[.145]">
              <CreditCard className="size-5 text-zinc-500" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-black dark:text-zinc-50">
                {t("paymentMethod.card", { brand: PAYMENT_METHOD.brand, last4: PAYMENT_METHOD.last4 })}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t("paymentMethod.expires", {
                  month: String(PAYMENT_METHOD.expMonth).padStart(2, "0"),
                  year: String(PAYMENT_METHOD.expYear),
                })}
              </p>
            </div>
          </div>
        </ReportCard>

        <ReportCard
          title={t("billingDetails.title")}
          description={t("billingDetails.description")}
          action={<Button size="sm" variant="secondary">{t("billingDetails.edit")}</Button>}
        >
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500 dark:text-zinc-400">{t("billingDetails.companyName")}</dt>
              <dd className="mt-0.5 text-black dark:text-zinc-50">{BILLING_DETAILS.companyName}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500 dark:text-zinc-400">{t("billingDetails.vatId")}</dt>
              <dd className="mt-0.5 text-black dark:text-zinc-50">{BILLING_DETAILS.vatId}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500 dark:text-zinc-400">{t("billingDetails.email")}</dt>
              <dd className="mt-0.5 break-all text-black dark:text-zinc-50">{BILLING_DETAILS.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500 dark:text-zinc-400">{t("billingDetails.address")}</dt>
              <dd className="mt-0.5 text-black dark:text-zinc-50">
                {BILLING_DETAILS.address.map((line) => (
                  <span key={line} className="block">{line}</span>
                ))}
              </dd>
            </div>
          </dl>
        </ReportCard>
      </div>

      <section aria-labelledby="billing-invoices-title" className="flex flex-col gap-3">
        <h2 id="billing-invoices-title" className="text-sm font-semibold text-black dark:text-zinc-50">
          {t("invoices.title")}
        </h2>
        <Table
          columns={invoiceColumns}
          data={INVOICES}
          rowKey={(invoice) => invoice.number}
          emptyMessage={t("invoices.empty")}
        />
      </section>
    </div>
  )
}
