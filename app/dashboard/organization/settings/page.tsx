"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Save } from "lucide-react"
import { useTranslations } from "next-intl"
import { defaultLocale, localeNames, locales, type Locale } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingRow } from "@/app/_components/setting-row/SettingRow"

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
const SLA_CLOCKS = ["always", "business", "alwaysRunning"] as const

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
 * Organization-wide settings, General section.
 * UI only for now: the API can't update an organization yet (and has no logo storage, address,
 * language, time zone, date format, issue prefix or SLA clock), so nothing here is saved — Save
 * stays disabled until it can.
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
  const [issuePrefix, setIssuePrefix] = useState("ACM")
  const [slaClock, setSlaClock] = useState<(typeof SLA_CLOCKS)[number]>("always")
  // a local preview of the picked file; nothing is uploaded
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Refill the form when the admin switches organization while on this page.
  const [shownOrganizationId, setShownOrganizationId] = useState(activeOrganizationId)
  if (activeOrganizationId !== shownOrganizationId) {
    setShownOrganizationId(activeOrganizationId)
    setName(organization?.name ?? "")
    setAddress(slugify(organization?.name ?? ""))
    setLogoUrl(null)
  }

  // Release the previous preview's object URL whenever it's replaced or the page unmounts.
  useEffect(() => {
    return () => {
      if (logoUrl) {
        URL.revokeObjectURL(logoUrl)
      }
    }
  }, [logoUrl])

  const pickLogo = (file: File | undefined) => {
    if (file) {
      setLogoUrl(URL.createObjectURL(file))
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {t("general.description", { name: name.trim() || (organization?.name ?? "") })}
      </p>

      <SectionCard title={t("general.organization.title")}>
        <SettingRow
          htmlFor="organization-name"
          label={t("general.organization.name.label")}
          description={t("general.organization.name.description")}
        >
          <div className="w-full sm:w-64">
            <Input
              id="organization-name"
              size="sm"
              required
              maxLength={255}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
        </SettingRow>
        <SettingRow
          htmlFor="organization-logo"
          label={t("general.organization.logo.label")}
          description={t("general.organization.logo.description")}
        >
          <div className="flex items-center gap-3">
            <div className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-md bg-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-400">
              {logoUrl
                ? <Image src={logoUrl} alt={t("general.organization.logo.previewAlt")} width={32} height={32} unoptimized className="size-full object-contain" />
                : name.trim().slice(0, 2).toUpperCase()}
            </div>
            <Button id="organization-logo" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              {t("general.organization.logo.change")}
            </Button>
            {logoUrl && (
              <Button variant="ghost" size="sm" onClick={() => setLogoUrl(null)}>
                {t("general.organization.logo.remove")}
              </Button>
            )}
            {/* no shared file field yet (FileInput is deferred in the KB): a hidden native input behind the button */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/svg+xml,image/jpeg,image/webp"
              hidden
              onChange={(event) => {
                pickLogo(event.target.files?.[0])
                event.target.value = ""
              }}
            />
          </div>
        </SettingRow>
        <SettingRow
          htmlFor="organization-address"
          label={t("general.organization.address.label")}
          description={t("general.organization.address.description")}
        >
          <div className="w-full sm:w-64">
            <Input
              id="organization-address"
              size="sm"
              value={address}
              onChange={(event) => setAddress(slugify(event.target.value))}
              append={<span className="text-zinc-500">{ADDRESS_DOMAIN}</span>}
            />
          </div>
        </SettingRow>
      </SectionCard>

      <SectionCard title={t("general.region.title")} meta={t("general.region.meta")}>
        <SettingRow
          htmlFor="organization-language"
          label={t("general.region.language.label")}
          description={t("general.region.language.description")}
        >
          <div className="w-full sm:w-40">
            <Select
              id="organization-language"
              size="sm"
              value={language}
              onChange={(value) => setLanguage(value as Locale)}
              options={locales.map((locale) => ({ value: locale, label: localeNames[locale] }))}
            />
          </div>
        </SettingRow>
        <SettingRow
          htmlFor="organization-time-zone"
          label={t("general.region.timeZone.label")}
          description={t("general.region.timeZone.description")}
        >
          <div className="w-full sm:w-56">
            <Select
              id="organization-time-zone"
              size="sm"
              value={timeZone}
              onChange={setTimeZone}
              options={TIME_ZONES.map((value) => ({ value, label: value }))}
            />
          </div>
        </SettingRow>
        <SettingRow
          htmlFor="organization-date-format"
          label={t("general.region.dateFormat.label")}
          description={t("general.region.dateFormat.description")}
        >
          <div className="flex gap-2">
            <div className="w-36">
              <Select
                id="organization-date-format"
                size="sm"
                value={dateFormat}
                onChange={(value) => setDateFormat(value as (typeof DATE_FORMATS)[number])}
                options={DATE_FORMATS.map((value) => ({ value, label: exampleDate(value) }))}
              />
            </div>
            <div className="w-32">
              <Select
                id="organization-week-start"
                size="sm"
                value={weekStart}
                onChange={(value) => setWeekStart(value as (typeof WEEK_STARTS)[number])}
                options={WEEK_STARTS.map((value) => ({ value, label: t(`general.region.weekStart.${value}`) }))}
              />
            </div>
          </div>
        </SettingRow>
      </SectionCard>

      <SectionCard title={t("general.issues.title")} meta={t("general.issues.meta")}>
        <SettingRow
          htmlFor="organization-issue-prefix"
          label={t("general.issues.idPrefix.label")}
          description={t("general.issues.idPrefix.description", { example: `${issuePrefix || "ACM"}-1042` })}
        >
          <div className="w-full sm:w-28">
            <Input
              id="organization-issue-prefix"
              size="sm"
              maxLength={6}
              value={issuePrefix}
              onChange={(event) => setIssuePrefix(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            />
          </div>
        </SettingRow>
        <SettingRow
          htmlFor="organization-sla-clock"
          label={t("general.issues.sla.label")}
          description={t("general.issues.sla.description")}
        >
          <div className="w-full sm:w-64">
            <Select
              id="organization-sla-clock"
              size="sm"
              value={slaClock}
              onChange={(value) => setSlaClock(value as (typeof SLA_CLOCKS)[number])}
              options={SLA_CLOCKS.map((value) => ({ value, label: t(`general.issues.sla.options.${value}`) }))}
            />
          </div>
        </SettingRow>
      </SectionCard>

      <div className="flex items-center justify-end gap-3 pt-2">
        <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
        <Button icon={Save} disabled>
          {t("save")}
        </Button>
      </div>
    </div>
  )
}

export default OrganizationSettingsPage
