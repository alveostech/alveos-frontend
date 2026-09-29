"use client"

import { useState, useSyncExternalStore } from "react"
import { Check, Copy, Save } from "lucide-react"
import { useTranslations } from "next-intl"
import { defaultLocale, locales, type Locale } from "@/i18n/config"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Switch } from "@/app/_components/input/Switch"
import { Textarea } from "@/app/_components/input/Textarea"
import { PublicPagePreview } from "@/app/_components/public-page-preview/PublicPagePreview"
import { useDepartment } from "../department-context"

type Content = { heading: string, intro: string, thanks: string }
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT"
// the KB's proposed standard levels (still TBD with the cofounders — FR-TKT "Priority")
const PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"]

const EMPTY_CONTENT: Content = { heading: "", intro: "", thanks: "" }

/** "Customer Success" → "customer-success" — a default for the page address. */
const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

// The host only exists in the browser: read it there without a hydration mismatch.
const subscribeToHost = () => () => {}
const readHost = () => window.location.host
const readHostOnServer = () => ""

/**
 * The department's customer-facing page: where customers submit tickets to it.
 * UI only for now: there's no public pages backend yet, so nothing here is saved and the page
 * doesn't exist yet — Save stays disabled until it does.
 */
const DepartmentPublicPage = () => {
  const t = useTranslations("department.publicPage")
  const { department, membership } = useDepartment()
  const host = useSyncExternalStore(subscribeToHost, readHost, readHostOnServer)

  const organizationSlug = slugify(membership.organization.name)
  const [accepting, setAccepting] = useState(false)
  const [slug, setSlug] = useState(() => slugify(department.name))
  const [language, setLanguage] = useState<Locale>(defaultLocale)
  const [content, setContent] = useState<Record<Locale, Content>>(
    () => Object.fromEntries(locales.map((locale) => [locale, EMPTY_CONTENT])) as Record<Locale, Content>,
  )
  const [customerPriority, setCustomerPriority] = useState(false)
  const [defaultPriority, setDefaultPriority] = useState<Priority>("MEDIUM")
  const [attachments, setAttachments] = useState(true)
  const [copied, setCopied] = useState(false)

  const address = `${host}/${organizationSlug}/${slug || "…"}`
  const current = content[language]

  const setField = (field: keyof Content, value: string) =>
    setContent((all) => ({ ...all, [language]: { ...all[language], [field]: value } }))

  const copyAddress = () => {
    void navigator.clipboard.writeText(`${window.location.protocol}//${address}`).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("availability.title")}</h2>
            <Chip>{t("status.notPublished")}</Chip>
          </div>
          <Switch
            checked={accepting}
            onChange={setAccepting}
            label={t("availability.accepting")}
            description={t("availability.acceptingDescription")}
          />
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                id="public-page-slug"
                label={t("availability.address")}
                value={slug}
                onChange={(event) => setSlug(slugify(event.target.value))}
                caption={<span className="font-mono">{address}</span>}
              />
            </div>
            {/* aligned with the input, above its caption */}
            <div className="mb-5">
              <Button variant="secondary" icon={copied ? Check : Copy} onClick={copyAddress} disabled={!slug}>
                {copied ? t("availability.copied") : t("availability.copy")}
              </Button>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("content.title")}</h2>
            <FilterTabs
              label={t("content.languageLabel")}
              value={language}
              onChange={setLanguage}
              items={locales.map((locale) => ({
                value: locale,
                // a trailing dot marks a language whose heading isn't filled in yet
                label: content[locale].heading.trim() ? locale.toUpperCase() : `${locale.toUpperCase()} ·`,
              }))}
            />
          </div>
          <Input
            id="public-page-heading"
            label={t("content.heading")}
            placeholder={t("content.headingPlaceholder")}
            value={current.heading}
            onChange={(event) => setField("heading", event.target.value)}
          />
          <Textarea
            id="public-page-intro"
            label={t("content.intro")}
            placeholder={t("content.introPlaceholder")}
            rows={4}
            value={current.intro}
            onChange={(event) => setField("intro", event.target.value)}
          />
          <Input
            id="public-page-thanks"
            label={t("content.thanks")}
            placeholder={t("content.thanksPlaceholder")}
            value={current.thanks}
            onChange={(event) => setField("thanks", event.target.value)}
          />
          <p className="text-sm text-zinc-500">{t("content.languageHint")}</p>
        </section>

        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("form.title")}</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("form.description")}</p>
          </div>
          <Switch
            checked={customerPriority}
            onChange={setCustomerPriority}
            label={t("form.customerPriority")}
            description={t("form.customerPriorityDescription")}
          />
          <Select
            id="public-page-default-priority"
            label={t("form.defaultPriority")}
            value={defaultPriority}
            onChange={(value) => setDefaultPriority(value as Priority)}
            options={PRIORITIES.map((priority) => ({ value: priority, label: t(`priorities.${priority}`) }))}
          />
          <Switch
            checked={attachments}
            onChange={setAttachments}
            label={t("form.attachments")}
            description={t("form.attachmentsDescription")}
          />
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-black/8 pt-6 dark:border-white/[.145]">
          <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
          <Button icon={Save} disabled>
            {t("save")}
          </Button>
        </div>
      </div>

      <aside aria-label={t("preview.label")} className="flex flex-col gap-3 lg:sticky lg:top-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("preview.title")}</h2>
          <span className="text-xs text-zinc-500">{t("preview.hint", { language: language.toUpperCase() })}</span>
        </div>
        <PublicPagePreview
          organizationName={membership.organization.name}
          departmentName={department.name}
          address={address}
          heading={current.heading}
          intro={current.intro}
          accepting={accepting}
          showPriority={customerPriority}
          showAttachments={attachments}
        />
      </aside>
    </div>
  )
}

export default DepartmentPublicPage
