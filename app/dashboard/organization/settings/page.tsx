"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ImageUp, Save, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { defaultLocale, localeNames, locales, type Locale } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"

/**
 * Organization-wide settings.
 * UI only for now: the API can't update an organization yet (and has no logo storage or
 * default-language column), so nothing here is saved — Save stays disabled until it can.
 */
const OrganizationSettingsPage = () => {
  const t = useTranslations("organization.settings")
  const { memberships, activeOrganizationId } = useSession()
  const organization = memberships.find(
    (membership) => membership.organizationId === activeOrganizationId,
  )?.organization

  const [name, setName] = useState(organization?.name ?? "")
  const [language, setLanguage] = useState<Locale>(defaultLocale)
  // a local preview of the picked file; nothing is uploaded
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Refill the form when the admin switches organization while on this page.
  const [shownOrganizationId, setShownOrganizationId] = useState(activeOrganizationId)
  if (activeOrganizationId !== shownOrganizationId) {
    setShownOrganizationId(activeOrganizationId)
    setName(organization?.name ?? "")
    setLanguage(defaultLocale)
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
    <div className="flex max-w-2xl flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("general.title")}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("general.description")}</p>
        </div>
        <Input
          id="organization-name"
          label={t("general.name")}
          required
          maxLength={255}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Select
          id="organization-language"
          label={t("general.language")}
          caption={t("general.languageCaption")}
          value={language}
          onChange={(value) => setLanguage(value as Locale)}
          options={locales.map((locale) => ({ value: locale, label: localeNames[locale] }))}
        />
      </section>

      <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("logo.title")}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("logo.description")}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-black/15 bg-black/[.02] text-xl font-semibold text-zinc-500 dark:border-white/20 dark:bg-white/[.03]">
            {logoUrl
              ? <Image src={logoUrl} alt={t("logo.previewAlt")} width={64} height={64} unoptimized className="size-full object-contain" />
              : (name.trim()[0] ?? "").toUpperCase()}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" icon={ImageUp} onClick={() => fileInputRef.current?.click()}>
              {logoUrl ? t("logo.replace") : t("logo.upload")}
            </Button>
            {logoUrl && (
              <Button variant="ghost" size="sm" icon={X} onClick={() => setLogoUrl(null)}>
                {t("logo.remove")}
              </Button>
            )}
          </div>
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
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-black/8 pt-6 dark:border-white/[.145]">
        <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
        <Button icon={Save} disabled>
          {t("save")}
        </Button>
      </div>
    </div>
  )
}

export default OrganizationSettingsPage
