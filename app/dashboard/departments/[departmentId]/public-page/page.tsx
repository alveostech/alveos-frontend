"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { Check, Copy, ExternalLink, Save } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { defaultLocale, locales, type Locale } from "@/i18n/config"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Modal } from "@/app/_components/dialog/Modal"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Switch } from "@/app/_components/input/Switch"
import { Textarea } from "@/app/_components/input/Textarea"
import { PublicFormFields, type PublicFormField } from "@/app/_components/public-form-fields/PublicFormFields"
import { PublicPagePreview } from "@/app/_components/public-page-preview/PublicPagePreview"
import { MOCK_PROJECTS } from "@/app/_lib/issues/projects-mock"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useDepartment } from "../department-context"

type Content = { heading: string, intro: string, thanks: string }
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT"
// the KB's proposed standard levels (still TBD with the cofounders — FR-TKT "Priority")
const PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"]

const EMPTY_CONTENT: Content = { heading: "", intro: "", thanks: "" }

// "Where new requests go": the department alone, or one of the projects.
const NO_PROJECT = "none"
// Read to compare the department's members with the project's: one page — enough at MVP sizes.
const MEMBERS_PAGE_SIZE = 100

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

const emptyContents = () =>
  Object.fromEntries(locales.map((locale) => [locale, EMPTY_CONTENT])) as Record<Locale, Content>

/**
 * The department's customer-facing page: where customers submit tickets to it.
 * UI only for now: there's no public pages backend yet, so nothing here is saved and the page
 * doesn't exist yet — Save stays disabled until it does. Discard brings back the starting values.
 */
const DepartmentPublicPage = () => {
  const t = useTranslations("department.publicPage")
  const format = useFormatter()
  const { department, membership } = useDepartment()
  const host = useSyncExternalStore(subscribeToHost, readHost, readHostOnServer)
  const { issueTypes, fields: customFields } = useDepartmentIssueTypes(department.id)

  // The form creates issues of the type with a customer: at most one per department.
  const requesterType = issueTypes.find((issueType) => issueType.requester && !issueType.archived)
  // The type's active fields, and whether staff need them filled in.
  const typeFields = (requesterType?.fields ?? [])
    .filter((config) => config.used)
    .flatMap((config) => {
      const field = customFields.find((item) => item.id === config.fieldId && item.archivedAt === null)
      return field ? [{ fieldId: field.id, name: field.name, staffRequired: config.required }] : []
    })

  // The form starts with the fields staff need, required.
  const startingFormFields = (): PublicFormField[] =>
    typeFields
      .filter((field) => field.staffRequired)
      .map((field) => ({ fieldId: field.fieldId, name: field.name, required: true, wording: "" }))

  const organizationSlug = slugify(membership.organization.name)
  const [accepting, setAccepting] = useState(false)
  const [slug, setSlug] = useState(() => slugify(department.name))
  const [language, setLanguage] = useState<Locale>(defaultLocale)
  const [content, setContent] = useState<Record<Locale, Content>>(emptyContents)
  const [customerPriority, setCustomerPriority] = useState(false)
  const [defaultPriority, setDefaultPriority] = useState<Priority>("MEDIUM")
  const [attachments, setAttachments] = useState(true)
  const [formFields, setFormFields] = useState(startingFormFields)
  const [routing, setRouting] = useState(NO_PROJECT)
  const [suggestArticles, setSuggestArticles] = useState(true)
  const [copied, setCopied] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  // Names of the department's members, to tell who won't see requests routed to a project.
  // null while loading or if loading failed: the warning then leaves them out.
  const [memberNames, setMemberNames] = useState<string[] | null>(null)

  useEffect(() => {
    let cancelled = false

    void client.departments
      .listDepartmentUsers({ handler: { targetDepartmentId: department.id }, nItems: MEMBERS_PAGE_SIZE, sorter: "name" })
      .then(({ status, data }) => {
        if (!cancelled) {
          setMemberNames(status === 200 ? data.items.map((member) => member.name) : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMemberNames(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [department.id])

  const values = { accepting, slug, content, customerPriority, defaultPriority, attachments, formFields, routing, suggestArticles }
  const [startingValues] = useState(() => JSON.stringify(values))
  const unchanged = JSON.stringify(values) === startingValues

  const discard = () => {
    setAccepting(false)
    setSlug(slugify(department.name))
    setContent(emptyContents())
    setCustomerPriority(false)
    setDefaultPriority("MEDIUM")
    setAttachments(true)
    setFormFields(startingFormFields())
    setRouting(NO_PROJECT)
    setSuggestArticles(true)
  }

  // Fields staff need that the form may leave empty: those requests wait in Needs triage.
  const triageFields = typeFields.filter(
    (field) => field.staffRequired && !formFields.some((item) => item.fieldId === field.fieldId && item.required),
  )
  const routedProject = MOCK_PROJECTS.find((project) => String(project.id) === routing)
  // Mock projects only know their members by name.
  const notInProject = routedProject && memberNames
    ? memberNames.filter((name) => !routedProject.members.some((member) => member.name === name))
    : []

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
    <div className="flex max-w-3xl flex-col gap-8">
      {/* Availability: the status on top, then what sets it. */}
      <section
        aria-label={t("availability.title")}
        className="flex flex-col rounded-xl border border-black/8 bg-white dark:border-white/[.145] dark:bg-black"
      >
        {/* Nothing is published yet: the status follows "Accept tickets from customers". */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-black dark:text-zinc-50">
            <span aria-hidden className={`size-2 rounded-full ${accepting ? "bg-green-600" : "bg-zinc-400 dark:bg-zinc-500"}`} />
            {accepting ? t("status.live") : t("status.notPublished")}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
            {t("status.address", { address })}
          </span>
          <Button variant="secondary" size="sm" icon={ExternalLink} onClick={() => setPreviewOpen(true)}>
            {t("preview.open")}
          </Button>
        </div>
        <div className="flex flex-col gap-4 border-t border-black/8 p-4 dark:border-white/[.145]">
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
          <Switch
            checked={accepting}
            onChange={setAccepting}
            label={t("availability.accepting")}
            description={t("availability.acceptingDescription")}
          />
        </div>
      </section>

      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-4">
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

        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("fields.title")}</h2>
            {requesterType && (
              <span className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                {t.rich("fields.creates", {
                  type: () => <IssueTypeBadge color={requesterType.color}>{requesterType.name}</IssueTypeBadge>,
                })}
              </span>
            )}
          </div>
          {!requesterType ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {t.rich("fields.noRequesterType", {
                link: (chunks) => (
                  <Link
                    href={`/dashboard/departments/${department.id}/settings/issue-types`}
                    className="underline underline-offset-2 hover:text-black dark:hover:text-zinc-50"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          ) : (
            <>
              <PublicFormFields
                id="public-page-fields"
                fields={formFields}
                onChange={setFormFields}
              />
              {triageFields.length > 0 && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t("fields.triageNote", {
                    count: triageFields.length,
                    fields: format.list(triageFields.map((field) => field.name)),
                  })}
                </p>
              )}
            </>
          )}
        </section>

        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("routing.title")}</h2>
          <div className="max-w-sm">
            <Select
              id="public-page-routing"
              label={t("routing.label")}
              value={routing}
              onChange={setRouting}
              options={[
                { value: NO_PROJECT, label: t("routing.none", { department: department.name }) },
                ...MOCK_PROJECTS.map((project) => ({ value: String(project.id), label: project.name })),
              ]}
            />
          </div>
          {routedProject && (
            <Callout tone="warning">
              {t.rich(notInProject.length ? "routing.warningMissing" : "routing.warning", {
                project: routedProject.name,
                count: routedProject.members.length,
                department: department.name,
                missing: notInProject.length,
                b: (chunks) => <b className="font-semibold">{chunks}</b>,
              })}
              {notInProject.length > 0 && (
                <span className="mt-2 flex items-center gap-2">
                  <AvatarStack names={notInProject} max={3} />
                  <Link
                    href={`/dashboard/projects/${routedProject.id}/members`}
                    className="font-medium underline underline-offset-2"
                  >
                    {t("routing.addToProject")}
                  </Link>
                </span>
              )}
            </Callout>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {routedProject ? t("routing.projectHint") : t("routing.departmentHint", { department: department.name })}
          </p>
        </section>

        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("articles.title")}</h2>
          <Checkbox
            id="public-page-suggest-articles"
            label={t("articles.suggest")}
            caption={t("articles.suggestDescription")}
            checked={suggestArticles}
            onChange={(event) => setSuggestArticles(event.target.checked)}
          />
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-black/8 pt-6 dark:border-white/[.145]">
          <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
          <Button variant="secondary" disabled={unchanged} onClick={discard}>
            {t("discard")}
          </Button>
          <Button icon={Save} disabled>
            {t("save")}
          </Button>
        </div>
      </div>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        size="xl"
        title={t("preview.title")}
        description={t("preview.hint", { language: language.toUpperCase() })}
      >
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
      </Modal>
    </div>
  )
}

export default DepartmentPublicPage
