"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CircleAlert, RotateCcw, Save, Upload } from "lucide-react"
import { parseAsInteger, useQueryState } from "nuqs"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE_TIME } from "@/i18n/config"
import { type AiPromptItem, type AiPromptKey, type AiPromptVersion, type AiPromptWarning, contentInUse } from "@/app/_lib/staff/ai-prompts"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useUnsavedChanges } from "@/app/_hooks/use-unsaved-changes"
import { AiPromptPreviewPanel } from "@/app/_components/ai-prompt-preview-panel/AiPromptPreviewPanel"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Chip } from "@/app/_components/chip/Chip"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Textarea } from "@/app/_components/input/Textarea"
import { PromptDiff } from "@/app/_components/prompt-diff/PromptDiff"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useToast } from "@/app/_components/toast/Toast"

/**
 * One system prompt in a scope (global, or `?organizationId=` that organization's own): edit it, save drafts with
 * their warnings, try a draft on real data, make it the one in use, go back to the default, browse the history.
 */
const StaffPromptPage = ({ params }: PageProps<"/dashboard/staff/prompts/[promptKey]">) => {
  const promptKey = use(params).promptKey as AiPromptKey
  const [organizationIdParam] = useQueryState("organizationId", parseAsInteger)
  const organizationId = organizationIdParam ?? undefined
  const t = useTranslations("staff.prompt")
  const tPrompts = useTranslations("aiPrompts")
  const tWarnings = useTranslations("aiPromptWarnings")
  const format = useFormatter()
  const { show: showToast } = useToast()

  const [prompt, setPrompt] = useState<AiPromptItem | null>(null)
  const [history, setHistory] = useState<AiPromptVersion[]>([])
  const [organizationName, setOrganizationName] = useState<string | null>(null)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const showLoadingSkeleton = useDelayedFlag(prompt === null && !error, 1000)

  const [content, setContent] = useState("")
  // the saved version the editor shows, while its content is untouched: what previews and activation act on
  const [saved, setSaved] = useState<AiPromptVersion | null>(null)
  const [warnings, setWarnings] = useState<AiPromptWarning[]>([])
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [comparing, setComparing] = useState<AiPromptVersion | null>(null)

  // Edited and not saved: closing the tab asks first.
  useUnsavedChanges(prompt !== null && content !== (saved?.content ?? contentInUse(prompt)))

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      client.staff.listAiPrompts({ organizationId }),
      client.staff.getAiPromptHistory({ promptKey, organizationId }),
      organizationId === undefined ? null : client.organizations.getOrganization({ handler: { targetOrganizationId: organizationId } }),
    ])
      .then(([prompts, versions, organization]) => {
        if (cancelled) {
          return
        }
        const found = prompts.data.items.find((item) => item.promptKey === promptKey)
        if (prompts.status !== 200 || versions.status !== 200 || !found || (organization && organization.status !== 200)) {
          setError(true)
          return
        }
        setPrompt(found)
        setHistory(versions.data.items)
        setOrganizationName(organization?.data.name ?? null)
        // the editor starts from what the scope sends now, only on the first load
        if (reloadKey === 0) {
          setContent(contentInUse(found))
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
    return () => {
      cancelled = true
    }
    // reloadKey: the history after an action; the editor keeps what it shows
  }, [promptKey, organizationId, reloadKey])

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }
  if (!prompt) {
    return showLoadingSkeleton ? <Skeleton count={6} /> : null
  }

  const inUse = organizationId === undefined ? prompt.global : prompt.organization
  const current = contentInUse(prompt)
  const edited = saved === null || content !== saved.content
  // a version written from the one in use in this scope, else (for an organization) the global one
  const basedOnVersionId = inUse?.id ?? (organizationId === undefined ? null : prompt.global?.id ?? null)
  const reload = () => setReloadKey((key) => key + 1)

  const saveDraft = () => {
    setBusy(true)
    setActionError(false)
    void client.staff.saveAiPromptDraft({ promptKey, organizationId, content, basedOnVersionId })
      .then(({ status, data }) => {
        if (status !== 200) {
          setActionError(true)
          return
        }
        setSaved(data.version)
        setWarnings(data.warnings)
        reload()
        showToast(t("savedToast"))
      })
      .catch(() => setActionError(true))
      .finally(() => setBusy(false))
  }

  const activate = () => {
    if (!saved) {
      return
    }
    setBusy(true)
    setActionError(false)
    void client.staff.activateAiPromptVersion({ versionId: saved.id })
      .then(({ status, data }) => {
        if (status !== 200) {
          setActionError(true)
          return
        }
        setSaved(data)
        reload()
        showToast(t("activatedToast"))
      })
      .catch(() => setActionError(true))
      .finally(() => setBusy(false))
  }

  const confirmReset = () => {
    setBusy(true)
    setActionError(false)
    void client.staff.resetAiPromptToDefault({ promptKey, organizationId })
      .then(({ status }) => {
        if (status !== 200) {
          setActionError(true)
          return
        }
        setResetOpen(false)
        setSaved(null)
        setWarnings([])
        // what the scope sends now: the global prompt, or the default
        setContent(organizationId === undefined ? prompt.defaultContent : prompt.global?.content ?? prompt.defaultContent)
        reload()
        showToast(t("resetToast"))
      })
      .catch(() => setActionError(true))
      .finally(() => setBusy(false))
  }

  const load = (version: AiPromptVersion) => {
    setContent(version.content)
    setSaved(version)
    setWarnings([])
  }

  const versionLabel = (version: AiPromptVersion) =>
    t("versionLabel", { date: format.dateTime(new Date(version.creationTimestamp), NUMERIC_DATE_TIME), author: version.author?.name ?? t("deletedAccount") })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link href={organizationId === undefined ? "/dashboard/staff/prompts" : `/dashboard/staff/organizations/${organizationId}`} className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg">
          <ArrowLeft aria-hidden className="size-4" />
          {organizationId === undefined ? t("backToPrompts") : t("backToOrganization", { name: organizationName ?? "" })}
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="text-xl font-semibold tracking-tight text-fg">{tPrompts(`${promptKey}.name`)}</h2>
          <Chip tone={organizationId === undefined ? "default" : "accent"}>
            {organizationId === undefined ? t("scopeGlobal") : t("scopeOrganization", { name: organizationName ?? "" })}
          </Chip>
          <Chip tone={prompt.source === "DEFAULT" ? "default" : "accent"}>{t(`sources.${prompt.source}`)}</Chip>
        </div>
        <p className="text-sm text-fg-muted">{tPrompts(`${promptKey}.description`)}</p>
      </div>

      {prompt.globalChanged && (
        <Callout tone="warning" icon={CircleAlert}>{t("globalChanged")}</Callout>
      )}

      <ReportCard
        surface="dashboard"
        title={t("editor")}
        description={prompt.placeholders.length > 0
          ? t("placeholders", { names: prompt.placeholders.map((name) => `{{${name}}}`).join(", ") })
          : prompt.json ? t("jsonNote") : undefined}
      >
        <div className="flex flex-col gap-4">
          <Textarea
            id="ai-prompt-content"
            aria-label={t("editor")}
            className="min-h-[24rem] font-mono text-[13px] leading-5"
            maxLength={50000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
          {warnings.length > 0 && !edited && (
            <Callout tone="warning" icon={CircleAlert}>
              <p className="font-medium">{t("warningsTitle")}</p>
              <ul className="mt-1 list-disc pl-5">
                {warnings.map((warning) => (
                  <li key={`${warning.code}:${warning.value ?? ""}`}>{tWarnings(warning.code, { value: warning.value ?? "" })}</li>
                ))}
              </ul>
            </Callout>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" icon={Save} onClick={saveDraft} loading={busy} disabled={!edited || !content.trim()}>
              {t("saveDraft")}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={Upload}
              onClick={activate}
              disabled={busy || edited || saved.active || !saved.previewedAt}
            >
              {t("activate")}
            </Button>
            {inUse && (
              <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setResetOpen(true)} disabled={busy} className="ml-auto">
                {organizationId === undefined ? t("resetGlobal") : t("resetOrganization")}
              </Button>
            )}
          </div>
          <p className="text-xs text-fg-muted">
            {edited ? t("stateEdited") : saved.active ? t("stateActive") : saved.previewedAt ? t("statePreviewed") : t("stateSaved")}
          </p>
          {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t("actionError")}</p>}
        </div>
      </ReportCard>

      <ReportCard surface="dashboard" title={t("changes")} description={t("changesDescription")}>
        <PromptDiff before={current} after={content} />
      </ReportCard>

      <AiPromptPreviewPanel
        prompt={prompt}
        organizationId={organizationId}
        versionId={edited ? null : saved.id}
        onPreviewed={() => setSaved((version) => version && { ...version, previewedAt: new Date().toISOString() })}
      />

      <ReportCard surface="dashboard" title={t("history")}>
        {history.length === 0 ? (
          <p className="text-sm text-fg-muted">{t("noHistory")}</p>
        ) : (
          <ol className="flex flex-col divide-y divide-black/8 dark:divide-line">
            {history.map((version) => (
              <li key={version.id} className="flex flex-col gap-2 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="tabular-nums text-fg">{versionLabel(version)}</span>
                  {version.active && <Chip tone="accent">{t("inUse")}</Chip>}
                  {version.previewedAt && !version.active && <Chip>{t("previewed")}</Chip>}
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setComparing(comparing?.id === version.id ? null : version)}>
                      {comparing?.id === version.id ? t("hideDiff") : t("showDiff")}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => load(version)}>{t("load")}</Button>
                  </span>
                </div>
                {comparing?.id === version.id && <PromptDiff before={current} after={version.content} />}
              </li>
            ))}
          </ol>
        )}
      </ReportCard>

      <ConfirmModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={confirmReset}
        title={organizationId === undefined ? t("resetModal.titleGlobal") : t("resetModal.titleOrganization", { name: organizationName ?? "" })}
        confirmLabel={t("resetModal.confirm")}
        confirmIcon={RotateCcw}
        loading={busy}
        error={actionError ? t("actionError") : undefined}
      >
        <p>{organizationId === undefined ? t("resetModal.bodyGlobal") : t("resetModal.bodyOrganization")}</p>
      </ConfirmModal>
    </div>
  )
}

export default StaffPromptPage
