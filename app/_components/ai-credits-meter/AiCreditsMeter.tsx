"use client"

import { useFormatter, useTranslations } from "next-intl"
import { NUMERIC_DATE } from "@/i18n/config"
import { type OrganizationCredits, creditsResetOn } from "@/app/_lib/staff/credits"
import { UsageMeter } from "@/app/_components/usage-meter/UsageMeter"

const CREDITS = { maximumFractionDigits: 2 } as const
const RESET_DATE = { ...NUMERIC_DATE, timeZone: "UTC" } as const

/**
 * An organization's AI credits this month as a bar: used against what's included (the allowance and the
 * month's top-ups), overage and when it resets. Without an allowance, the credits used with no bar.
 */
export const AiCreditsMeter = ({ credits }: { credits: OrganizationCredits }) => {
  const t = useTranslations("aiCreditsMeter")
  const format = useFormatter()
  const number = (value: number) => format.number(value, CREDITS)
  const resetsOn = format.dateTime(creditsResetOn(credits), RESET_DATE)

  if (credits.includedCredits === null) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-medium text-fg">{t("label")}</span>
          <span className="text-sm text-fg-muted tabular-nums">{t("usedNoLimit", { used: number(credits.usedCredits) })}</span>
        </div>
        <p className="text-xs text-fg-muted">{t("noLimitCaption", { date: resetsOn })}</p>
      </div>
    )
  }

  const caption = [
    credits.grantedCredits > 0 ? t("granted", { credits: number(credits.grantedCredits) }) : null,
    credits.overageCredits > 0 ? t("overage", { credits: number(credits.overageCredits) }) : null,
    credits.exhausted ? t("exhausted") : t("resets", { date: resetsOn }),
  ].filter(Boolean).join(" · ")

  return (
    <UsageMeter
      label={t("label")}
      used={credits.usedCredits}
      limit={credits.includedCredits}
      value={t("value", { used: number(credits.usedCredits), limit: number(credits.includedCredits) })}
      caption={caption}
    />
  )
}
