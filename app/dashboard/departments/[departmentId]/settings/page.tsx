"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { Archive, ArchiveRestore, Check, Save } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { DepartmentUserPublicSchema } from "@/sdk/api"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import { LogoPicker } from "@/app/_components/logo-picker/LogoPicker"
import { PersonChip } from "@/app/_components/person-chip/PersonChip"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingRow } from "@/app/_components/setting-row/SettingRow"
import { SetupSummaryCard } from "@/app/_components/setup-summary-card/SetupSummaryCard"
import { ISSUE_STATUS_KINDS } from "@/app/_lib/issues/types"
import { useDepartmentDescription } from "@/app/_lib/issues/use-department-description"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useDepartmentLogo } from "@/app/_lib/issues/use-department-logo"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { useDepartment } from "../department-context"

const FORM_ID = "department-settings-form"
const MAX_CLOSING_DAYS = 365
// Same rule as the API: a letter, then letters or digits
const ISSUE_PREFIX_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/
const MAX_DESCRIPTION = 500
// Read to find the department's admins: one page — enough at MVP sizes.
const ADMINS_PAGE_SIZE = 100

type SaveError = "nameTaken" | "prefixTaken" | "nameOrPrefixTaken" | "saveError"

/**
 * The department's own settings — open to its admins and to org admins: name,
 * description, logo, closing rule and issue settings, then the issue setup at a glance.
 * Archiving and restoring the department is an organization-level decision: only org admins see that part.
 * An archived one is deleted from the organization's archived departments.
 */
const DepartmentSettingsPage = () => {
  const t = useTranslations("department.settings")
  const tArchive = useTranslations("organization.departments.archiveModal")
  const { department, membership, updateDepartment } = useDepartment()
  const isOrganizationAdmin = membership.role === "ADMIN"
  const base = `/dashboard/departments/${department.id}`
  const { logo: savedLogo, saveLogo } = useDepartmentLogo(department.id)
  const { description: savedDescription, saveDescription } = useDepartmentDescription(department.id)
  const { statuses } = useDepartmentStatuses(department.id)
  const { issueTypes, fields } = useDepartmentIssueTypes(department.id)

  const [name, setName] = useState(department.name)
  const [description, setDescription] = useState(savedDescription)
  const [logo, setLogo] = useState(savedLogo)
  const [autoClose, setAutoClose] = useState(department.autoCloseEnabled)
  const [days, setDays] = useState(String(department.autoCloseDays))
  const [idPrefix, setIdPrefix] = useState(department.issuePrefix)
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<SaveError | null>(null)

  // null while loading, or if loading failed: then only the link to Members shows.
  const [admins, setAdmins] = useState<DepartmentUserPublicSchema[] | null>(null)

  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [archiveError, setArchiveError] = useState(false)

  useEffect(() => {
    let cancelled = false

    void client.departments
      .listDepartmentUsers({ handler: { targetDepartmentId: department.id }, nItems: ADMINS_PAGE_SIZE, sorter: "name" })
      .then(({ status, data }) => {
        if (!cancelled) {
          setAdmins(status === 200 ? data.items.filter((member) => member.role === "ADMIN") : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdmins(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [department.id])

  const trimmedName = name.trim()
  const trimmedDescription = description.trim()
  const nameError = trimmedName === "" ? t("general.nameRequired") : null
  const daysNumber = Number(days)
  const daysError = autoClose && !(Number.isInteger(daysNumber) && daysNumber >= 1 && daysNumber <= MAX_CLOSING_DAYS)
    ? t("closing.daysInvalid", { max: MAX_CLOSING_DAYS })
    : null
  // an empty prefix keeps the saved one
  const nextPrefix = idPrefix || department.issuePrefix
  const prefixError = ISSUE_PREFIX_PATTERN.test(nextPrefix) ? null : t("issues.idPrefix.invalid")
  const nameUnchanged = trimmedName === department.name
  const descriptionUnchanged = trimmedDescription === savedDescription
  const closingUnchanged = autoClose === department.autoCloseEnabled && (!autoClose || daysNumber === department.autoCloseDays)
  const logoUnchanged = logo === savedLogo
  const prefixUnchanged = nextPrefix === department.issuePrefix
  // what the API saves; description and logo are kept locally until it has them
  const savedRemotely = nameUnchanged && closingUnchanged && prefixUnchanged
  const unchanged = savedRemotely && descriptionUnchanged && logoUnchanged

  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)
  const activeFields = fields.filter((field) => field.archivedAt === null)
  const archivedOptions = activeFields.reduce((total, field) => total + field.options.filter((option) => option.archived).length, 0)

  const flashSaved = () => {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  const discard = () => {
    setName(department.name)
    setDescription(savedDescription)
    setLogo(savedLogo)
    setAutoClose(department.autoCloseEnabled)
    setDays(String(department.autoCloseDays))
    setIdPrefix(department.issuePrefix)
    setShowErrors(false)
    setSaveError(null)
  }

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError || daysError || prefixError) {
      setShowErrors(true)
      return
    }
    if (unchanged) {
      return
    }
    if (!logoUnchanged) {
      saveLogo(logo)
    }
    if (!descriptionUnchanged) {
      saveDescription(trimmedDescription)
      setDescription(trimmedDescription)
    }
    if (savedRemotely) {
      flashSaved()
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      // only what changed: the API leaves out what isn't sent
      const { status, data } = await client.departments.updateDepartment({
        handler: { targetDepartmentId: department.id },
        ...(!nameUnchanged && { name: trimmedName }),
        ...(!prefixUnchanged && { issuePrefix: nextPrefix }),
        ...(!closingUnchanged && { autoCloseEnabled: autoClose, ...(autoClose && { autoCloseDays: daysNumber }) }),
      })
      if (status === 409) {
        // the API refuses a name or a prefix already in use: blame the one that changed
        setSaveError(prefixUnchanged ? "nameTaken" : nameUnchanged ? "prefixTaken" : "nameOrPrefixTaken")
        return
      }
      if (status !== 200) {
        setSaveError("saveError")
        return
      }
      updateDepartment(data)
      setName(data.name)
      setIdPrefix(data.issuePrefix)
      flashSaved()
    } catch {
      setSaveError("saveError")
    } finally {
      setSaving(false)
    }
  }

  const openArchive = () => {
    setArchiveError(false)
    setArchiveOpen(true)
  }

  // archives it, or restores it once archived
  const setArchived = (archive: boolean) => {
    setArchiving(true)
    setArchiveError(false)
    const body = { handler: { targetOrganizationId: department.organizationId }, departmentId: department.id }
    void (archive ? client.departments.archiveDepartment(body) : client.departments.restoreDepartment(body))
      .then(({ status, data }) => {
        if (status !== 200) {
          setArchiveError(true)
          return
        }
        updateDepartment(data)
        setArchiveOpen(false)
      })
      .catch(() => setArchiveError(true))
      .finally(() => setArchiving(false))
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
        <SectionCard title={t("general.title")}>
          <div className="max-w-md">
            <Input
              id="department-settings-name"
              label={t("general.name")}
              required
              maxLength={255}
              autoComplete="off"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setSaveError(null)
              }}
              error={
                (showErrors && nameError)
                || (saveError === "nameTaken" ? t("general.nameTaken") : undefined)
              }
            />
          </div>
          <Textarea
            id="department-settings-description"
            label={t("general.descriptionLabel")}
            placeholder={t("general.descriptionPlaceholder")}
            rows={2}
            maxLength={MAX_DESCRIPTION}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-black dark:text-zinc-50">{t("general.admins")}</span>
            <div className="flex flex-wrap items-center gap-2">
              {admins?.map((admin) => <PersonChip key={admin.id} name={admin.name} />)}
              <Link
                href={`${base}/settings/members`}
                className="text-xs text-zinc-500 underline underline-offset-2 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                {t("general.changeAdmins")}
              </Link>
            </div>
          </div>
        </SectionCard>

        <SectionCard title={t("logo.title")}>
          <p className="-mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t("logo.description")}</p>
          <LogoPicker value={logo} onChange={setLogo} name={trimmedName || department.name} />
        </SectionCard>

        <SectionCard title={t("closing.title")}>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-black dark:text-zinc-50">
              <Checkbox
                id="department-settings-auto-close"
                aria-label={t("closing.autoClose")}
                checked={autoClose}
                onChange={(event) => setAutoClose(event.target.checked)}
              />
              {t.rich("closing.rule", {
                days: () => (
                  <span className="inline-block w-20">
                    <Input
                      id="department-settings-closing-days"
                      type="number"
                      size="sm"
                      aria-label={t("closing.days")}
                      min={1}
                      max={MAX_CLOSING_DAYS}
                      step={1}
                      disabled={!autoClose}
                      value={days}
                      onChange={(event) => setDays(event.target.value)}
                      error={showErrors && !!daysError}
                    />
                  </span>
                ),
              })}
            </div>
            {showErrors && daysError && <p className="text-xs text-red-600 dark:text-red-400">{daysError}</p>}
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("closing.reopenHint")}</p>
          </div>
        </SectionCard>

        <SectionCard title={t("issues.title")}>
          <SettingRow
            htmlFor="department-settings-issue-prefix"
            label={t("issues.idPrefix.label")}
            description={t("issues.idPrefix.description", { example: `${nextPrefix}-1042` })}
          >
            <div className="w-full sm:w-28">
              <Input
                id="department-settings-issue-prefix"
                size="sm"
                maxLength={10}
                value={idPrefix}
                onChange={(event) => {
                  setIdPrefix(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                  setSaveError(null)
                }}
                error={
                  (showErrors && prefixError)
                  || (saveError === "prefixTaken" ? t("issues.idPrefix.taken") : undefined)
                }
              />
            </div>
          </SettingRow>
        </SectionCard>

        <section className="mt-2 flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-black dark:text-zinc-50">{t("setup.title")}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <SetupSummaryCard title={t("setup.statuses")} href={`${base}/settings/statuses`}>
              <span className="flex flex-wrap gap-x-3 gap-y-1">
                {ISSUE_STATUS_KINDS.map((kind) => (
                  <span key={kind} className="inline-flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                    <span aria-hidden className={`size-2 rounded-full ${STATUS_KIND_COLOR_CLASSES[kind]}`} />
                    {t(`setup.kindCount.${kind}`, { count: statuses.filter((status) => status.kind === kind).length })}
                  </span>
                ))}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{statuses.map((status) => status.name).join(" · ")}</span>
            </SetupSummaryCard>

            <SetupSummaryCard title={t("setup.issueTypes")} href={`${base}/settings/issue-types`}>
              <span className="flex flex-wrap gap-1.5">
                {activeTypes.map((issueType) => (
                  <IssueTypeBadge key={issueType.id} color={issueType.color}>
                    {issueType.name}
                  </IssueTypeBadge>
                ))}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {t("setup.sla", { count: activeTypes.filter((issueType) => issueType.sla).length })}
              </span>
            </SetupSummaryCard>

            <SetupSummaryCard title={t("setup.customFields")} href={`${base}/settings/custom-fields`}>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {activeFields.length ? activeFields.map((field) => field.name).join(" · ") : t("setup.noFields")}
              </span>
              {archivedOptions > 0 && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t("setup.archivedOptions", { count: archivedOptions })}
                </span>
              )}
            </SetupSummaryCard>

            {/* No public pages backend yet: a page is never published. */}
            <SetupSummaryCard title={t("setup.publicPage")} href={`${base}/settings/public-page`}>
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <span aria-hidden className="size-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
                {t("setup.notPublished")}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("setup.publicPageHint")}</span>
            </SetupSummaryCard>
          </div>
        </section>

        <div className="flex items-center justify-end gap-2">
          {(saveError === "saveError" || saveError === "nameOrPrefixTaken") && (
            <p className="mr-auto text-sm text-red-600 dark:text-red-400">{t(`general.${saveError}`)}</p>
          )}
          <Button variant="secondary" disabled={unchanged || saving} onClick={discard}>
            {t("general.discard")}
          </Button>
          <Button type="submit" icon={saved ? Check : Save} loading={saving} disabled={unchanged && !saved}>
            {saved ? t("general.saved") : t("general.save")}
          </Button>
        </div>
      </form>

      {isOrganizationAdmin && (
        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <h2 className="text-base font-semibold text-red-700 dark:text-red-400">{t("danger.title")}</h2>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-red-200 p-4 dark:border-red-900/60">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-black dark:text-zinc-50">{department.archivedAt ? t("danger.restore") : t("danger.archive")}</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {department.archivedAt ? t("danger.restoreDescription") : t("danger.archiveDescription")}
              </span>
            </div>
            {department.archivedAt ? (
              <Button variant="secondary" size="sm" icon={ArchiveRestore} loading={archiving} onClick={() => setArchived(false)}>
                {t("danger.restoreAction")}
              </Button>
            ) : (
              <Button variant="danger" size="sm" icon={Archive} onClick={openArchive}>
                {t("danger.archiveAction")}
              </Button>
            )}
          </div>
        </section>
      )}

      <ConfirmModal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={() => setArchived(true)}
        title={tArchive("title", { name: department.name })}
        confirmLabel={tArchive("confirm")}
        confirmIcon={Archive}
        loading={archiving}
        error={archiveError ? tArchive("error") : undefined}
      >
        <p>{tArchive("body")}</p>
      </ConfirmModal>
    </div>
  )
}

export default DepartmentSettingsPage
