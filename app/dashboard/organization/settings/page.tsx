"use client"

import { useState } from "react"
import { Save } from "lucide-react"
import { useTranslations } from "next-intl"
import { defaultLocale, localeNames, locales, type Locale } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { LogoPicker } from "@/app/_components/logo-picker/LogoPicker"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingRow } from "@/app/_components/setting-row/SettingRow"
import { ArchiveRetentionSettings } from "./ArchiveRetentionSettings"

const ADDRESS_DOMAIN = ".alveos.ai"
const TIME_ZONES = [
  "Europe/Rome · CET",
  "Europe/London · GMT",
  "Europe/Berlin · CET",
  "Europe/Bucharest · EET",
  "America/New_York · EST",
  "America/Los_Angeles · PST",
]
const DATE_FORMATS = ["DMY", "MDY", "YMD"] as const
const WEEK_STARTS = ["monday", "sunday", "saturday"] as const

// "Acme Services" → "acme-services"
const slugify = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

// Today's date in the given order, e.g. DMY → 26/10/2026.
const exampleDate = (format: (typeof DATE_FORMATS)[number]) => {
  const now = new Date()
  const day = String(now.getDate()).padStart(2, "0")
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const year = String(now.getFullYear())
  return { DMY: [day, month, year], MDY: [month, day, year], YMD: [year, month, day] }[format].join("/")
}

/**
 * Organisation-wide settings, General section.
 * UI only for now: the API can't update an organisation yet (and has no logo storage, address,
 * language, time zone or date format), so nothing here is
 * saved — Save stays disabled until it can, and the danger-zone buttons do nothing.
 */
const OrganizationSettingsPage = () => {
  const t = useTranslations("organization.settings")
  const { memberships, activeOrganizationId } = useSession()
  const organization = memberships.find(
    (membership) => membership.organizationId === activeOrganizationId,
  )?.organization

  const [name, setName] = useState(organization?.name ?? "")
  const [address, setAddress] = useState(slugify(organization?.name ?? ""))
  const [language, setLanguage] = useState<Locale>(defaultLocale)
  const [timeZone, setTimeZone] = useState(TIME_ZONES[0])
  const [dateFormat, setDateFormat] = useState<(typeof DATE_FORMATS)[number]>("DMY")
  const [weekStart, setWeekStart] = useState<(typeof WEEK_STARTS)[number]>("monday")
  // a local preview of the picked file; nothing is uploaded
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  const reset = () => {
    setName(organization?.name ?? "")
    setAddress(slugify(organization?.name ?? ""))
    setLanguage(defaultLocale)
    setTimeZone(TIME_ZONES[0])
    setDateFormat("DMY")
    setWeekStart("monday")
    setLogoUrl(null)
  }

  // Refill the form when the admin switches organisation while on this page.
  const [shownOrganizationId, setShownOrganizationId] = useState(activeOrganizationId)
  if (activeOrganizationId !== shownOrganizationId) {
    setShownOrganizationId(activeOrganizationId)
    reset()
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {t("general.description", { name: name.trim() || (organization?.name ?? "") })}
      </p>

      <SectionCard title={t("general.profile.title")}>
        <LogoPicker value={logoUrl} onChange={setLogoUrl} name={name} hint={t("general.profile.logoHint")} />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <Input
            id="organization-name"
            size="sm"
            label={t("general.profile.name")}
            required
            omitRequiredStar
            maxLength={255}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Input
            id="organization-address"
            size="sm"
            label={t("general.profile.address")}
            value={address}
            onChange={(event) => setAddress(slugify(event.target.value))}
            append={<span className="text-zinc-500">{ADDRESS_DOMAIN}</span>}
          />
          <Select
            id="organization-language"
            size="sm"
            label={t("general.profile.language")}
            value={language}
            onChange={(value) => setLanguage(value as Locale)}
            options={locales.map((value) => ({ value, label: localeNames[value] }))}
          />
          <Select
            id="organization-time-zone"
            size="sm"
            label={t("general.profile.timeZone")}
            value={timeZone}
            onChange={setTimeZone}
            options={TIME_ZONES.map((value) => ({ value, label: value }))}
          />
          <Select
            id="organization-date-format"
            size="sm"
            label={t("general.profile.dateFormat")}
            value={dateFormat}
            onChange={(value) => setDateFormat(value as (typeof DATE_FORMATS)[number])}
            options={DATE_FORMATS.map((value) => ({ value, label: exampleDate(value) }))}
          />
          <Select
            id="organization-week-start"
            size="sm"
            label={t("general.profile.weekStart.label")}
            value={weekStart}
            onChange={(value) => setWeekStart(value as (typeof WEEK_STARTS)[number])}
            options={WEEK_STARTS.map((value) => ({ value, label: t(`general.profile.weekStart.${value}`) }))}
          />
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("general.profile.note")}</p>
      </SectionCard>

      <ArchiveRetentionSettings />

      <SectionCard title={t("general.danger.title")} tone="danger">
        <div>
          <SettingRow label={t("general.danger.export.label")} description={t("general.danger.export.description")}>
            <Button variant="secondary" size="sm">{t("general.danger.export.action")}</Button>
          </SettingRow>
          <SettingRow label={t("general.danger.delete.label")} description={t("general.danger.delete.description")}>
            <Button variant="danger" size="sm">{t("general.danger.delete.action")}</Button>
          </SettingRow>
        </div>
      </SectionCard>

      <div className="flex items-center justify-end gap-3 pt-2">
        <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
        <Button variant="secondary" onClick={reset}>
          {t("discard")}
        </Button>
        <Button icon={Save} disabled>
          {t("save")}
        </Button>
      </div>
    </div>
  )
}

export default OrganizationSettingsPage
