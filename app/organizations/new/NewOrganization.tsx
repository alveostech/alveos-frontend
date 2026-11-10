"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Building2, CircleAlert, CircleCheck, MessageSquareText, RotateCcw, Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { CreationDraftChat, type CreationDraftSuggestion } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { HoneycombTexture } from "@/app/_components/honeycomb-texture/HoneycombTexture"
import { OrganizationProposalEditor } from "@/app/_components/organization-proposal-editor/OrganizationProposalEditor"
import { StepsIndicator } from "@/app/_components/steps-indicator/StepsIndicator"
import { useCreationDraft } from "@/app/_hooks/use-creation-draft"
import type { OrganizationProposal } from "@/app/_lib/creation-drafts/creation-drafts"
import { useSession } from "@/app/_providers/session-provider"

const ALERT_CLASSES = "mx-6 mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400"

// Full on the right at mid height, fading to the left and to the top, as on Alvy's page.
const HONEYCOMB_MASK = "radial-gradient(ellipse 70% 80% at 85% 55%, #000 0%, transparent 70%)"

const EMPTY_PROPOSAL: OrganizationProposal = { name: null, description: "", departments: [], people: [], projects: [] }

// the person's open draft, or a new one: module level, so the hook loads it once per workspace
const startOrganizationDraft = async() => {
  try {
    const { status, data } = await client.creationDrafts.createOrganizationDraft({})
    return status === 200 ? data : null
  } catch {
    return null
  }
}

type WorkspaceProps = {
  /** Asks to throw the draft away and start again: the parent confirms it. */
  onRestart: (draftId: number) => void
}

/**
 * One draft being worked on: the conversation and files on the left, the proposal on the right, and the
 * actions above them. A new one is mounted (keyed) when the person starts again.
 */
const NewOrganizationWorkspace = ({ onRestart }: WorkspaceProps) => {
  const t = useTranslations("newOrganization")
  const router = useRouter()
  const { setActiveOrganizationId } = useSession()
  const draft = useCreationDraft(startOrganizationDraft)
  const [invite, setInvite] = useState<string[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createFailed, setCreateFailed] = useState(false)

  const proposal = draft.draft?.organizationProposal ?? EMPTY_PROPOSAL
  const busy = !draft.draft || draft.answering || draft.uploading || creating
  // nothing to lose yet: no message, no file, no proposal
  const started = !!draft.draft && (draft.messages.length > 0 || draft.files.length > 0 || draft.draft.organizationProposal !== null)

  const create = async() => {
    if (!draft.draft || !proposal.name?.trim()) {
      setShowErrors(true)
      return
    }
    setCreating(true)
    setCreateFailed(false)
    try {
      const { status, data } = await client.creationDrafts.confirmOrganizationDraft({ draftId: draft.draft.id, proposal, invite })
      if (status !== 200) {
        setCreateFailed(true)
        return
      }
      // the dashboard loads the session again, with the new organization in it
      setActiveOrganizationId(data.organizationId)
      router.push("/dashboard/knowledge-base")
    } catch {
      setCreateFailed(true)
    } finally {
      setCreating(false)
    }
  }

  // the proposal shows once the conversation has started: before, there's nothing in it
  const conversing = draft.messages.length > 0
  const missingName = !proposal.name?.trim()
  const step = creating ? 2 : conversing ? 1 : 0

  const suggestions: CreationDraftSuggestion[] = [
    { key: "upload", label: t("suggestions.upload"), icon: Upload, attach: true },
    { key: "describe", label: t("suggestions.describe.label"), icon: MessageSquareText, fill: t("suggestions.describe.fill") },
    { key: "departments", label: t("suggestions.departments.label"), icon: Building2, fill: t("suggestions.departments.fill") },
  ]

  return (
    <main className="relative isolate flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
      <HoneycombTexture stroke="rgba(245,211,59,.09)" mask={HONEYCOMB_MASK} />
      <h1 className="sr-only">{t("title")}</h1>

      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-3 px-6 pt-4 pb-2">
        <StepsIndicator aria-label={t("stepsLabel")} steps={[t("steps.share"), t("steps.review"), t("steps.create")]} current={step} />
        {started && (
          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            disabled={busy}
            onClick={() => draft.draft && onRestart(draft.draft.id)}
          >
            {t("restart")}
          </Button>
        )}
      </div>

      {draft.failure === "load" && <p role="alert" className={ALERT_CLASSES}>{t("loadFailed")}</p>}
      {draft.failure === "save" && <p role="alert" className={ALERT_CLASSES}>{t("saveFailed")}</p>}

      <div className={`grid min-h-0 flex-1 grid-cols-1 gap-4 lg:pr-6 lg:pb-4 ${conversing ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]" : ""}`}>
        <CreationDraftChat
          className="min-h-[32rem] lg:min-h-0"
          heading={t("heading")}
          intro={t("intro")}
          suggestions={suggestions}
          messages={draft.messages}
          files={draft.files}
          unsentFiles={draft.unsentFileIds.length}
          rejected={draft.rejected}
          answering={draft.answering}
          uploading={draft.uploading}
          failure={draft.failure}
          onSend={(text) => void draft.send(text)}
          onAddFiles={(files) => void draft.addFiles(files)}
          onRemoveFile={(file) => void draft.removeFile(file)}
        />

        {conversing && (
          <aside
            aria-label={t("proposal")}
            className="mx-6 mb-4 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface-sunken/95 dark:border-[#26262c] transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none lg:mx-0 lg:mb-0"
          >
            <div className="shrink-0 border-b border-line px-4 dark:border-[#26262c] pt-4 pb-3">
              <h2 className="text-base font-medium text-zinc-900 dark:text-zinc-50">{t("proposal")}</h2>
              <p className="mt-0.5 text-xs text-zinc-500">{t("proposalHint")}</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {draft.draft?.organizationProposal === null
                ? <p className="text-sm text-zinc-500">{t("proposalEmpty")}</p>
                : (
                  <OrganizationProposalEditor
                    proposal={proposal}
                    onChange={(organizationProposal) => draft.editProposal({ organizationProposal })}
                    invite={invite}
                    onInviteChange={setInvite}
                    showErrors={showErrors}
                  />
                )}
            </div>
            <div className="shrink-0 border-t border-line p-4 dark:border-[#26262c]">
              {createFailed && <p role="alert" className="mb-2 text-sm text-red-700 dark:text-red-400">{t("createFailed")}</p>}
              <p className={`mb-3 flex items-center gap-1.5 text-xs ${missingName ? "text-zinc-600 dark:text-zinc-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                {missingName ? <CircleAlert aria-hidden size={14} /> : <CircleCheck aria-hidden size={14} />}
                {missingName ? t("missingName") : t("ready", { name: proposal.name ?? "" })}
              </p>
              {/* who gets an email on create: nobody unless ticked */}
              <p className="mb-3 text-xs text-zinc-600 dark:text-zinc-400">{t("invitesSummary", { count: invite.length })}</p>
              <Button className="w-full" loading={creating} disabled={busy} onClick={() => void create()}>
                {t("create")}
              </Button>
            </div>
          </aside>
        )}
      </div>
    </main>
  )
}

/**
 * Creates an organization from files and a conversation: the model reads what's shared and fills the proposal,
 * asking for what's missing; the person edits it, ticks whom to invite, and creates it. The files and a summary
 * then open its knowledge base. Starting again throws the draft away, once confirmed.
 */
export const NewOrganization = () => {
  const t = useTranslations("newOrganization")
  // a new workspace (and draft) each time the person starts again
  const [session, setSession] = useState(0)
  const [restartDraftId, setRestartDraftId] = useState<number | null>(null)
  const [restartOpen, setRestartOpen] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const [restartFailed, setRestartFailed] = useState(false)

  const askRestart = (draftId: number) => {
    setRestartDraftId(draftId)
    setRestartFailed(false)
    setRestartOpen(true)
  }

  const restart = async() => {
    if (restartDraftId === null) {
      return
    }
    setRestarting(true)
    setRestartFailed(false)
    const { status } = await client.creationDrafts.discardCreationDraft({ draftId: restartDraftId }).catch(() => ({ status: 0 }))
    setRestarting(false)
    // already gone is as good as discarded
    if (status !== 200 && status !== 404) {
      setRestartFailed(true)
      return
    }
    setRestartOpen(false)
    setSession((current) => current + 1)
  }

  return (
    <>
      <NewOrganizationWorkspace key={session} onRestart={askRestart} />
      <ConfirmModal
        open={restartOpen}
        onClose={() => setRestartOpen(false)}
        onConfirm={() => void restart()}
        title={t("restartTitle")}
        confirmLabel={t("restartConfirm")}
        confirmIcon={RotateCcw}
        variant="danger"
        loading={restarting}
        error={restartFailed ? t("restartFailed") : undefined}
      >
        {t("restartBody")}
      </ConfirmModal>
    </>
  )
}
