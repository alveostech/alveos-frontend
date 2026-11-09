"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { CreationDraftChat } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { OrganizationProposalEditor } from "@/app/_components/organization-proposal-editor/OrganizationProposalEditor"
import { useCreationDraft } from "@/app/_hooks/use-creation-draft"
import type { OrganizationProposal } from "@/app/_lib/creation-drafts/creation-drafts"
import { useSession } from "@/app/_providers/session-provider"

const ALERT_CLASSES = "mb-3 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-sm text-red-400"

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

  return (
    <main className="flex min-h-0 flex-1 flex-col px-6 pt-5 pb-4">
      <div className="mb-4 flex min-h-8 items-center justify-between gap-4">
        <h1 className="text-page-title font-medium tracking-[-0.02em] text-zinc-50">{t("title")}</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            disabled={busy || !started}
            onClick={() => draft.draft && onRestart(draft.draft.id)}
          >
            {t("restart")}
          </Button>
          <Button size="sm" loading={creating} disabled={busy} onClick={() => void create()}>
            {t("create")}
          </Button>
        </div>
      </div>

      {draft.failure === "load" && <p role="alert" className={ALERT_CLASSES}>{t("loadFailed")}</p>}
      {createFailed && <p role="alert" className={ALERT_CLASSES}>{t("createFailed")}</p>}
      {draft.failure === "save" && <p role="alert" className={ALERT_CLASSES}>{t("saveFailed")}</p>}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <CreationDraftChat
          className="min-h-[24rem]"
          intro={t("intro")}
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
        <aside aria-label={t("proposal")} className="min-h-0 overflow-y-auto rounded-2xl border border-fg/10 dark:border-white/10 p-4">
          <h2 className="mb-1 text-base font-medium text-zinc-50">{t("proposal")}</h2>
          <p className="mb-4 text-xs text-zinc-500">{t("proposalHint")}</p>
          <OrganizationProposalEditor
            proposal={proposal}
            onChange={(organizationProposal) => draft.editProposal({ organizationProposal })}
            invite={invite}
            onInviteChange={setInvite}
            showErrors={showErrors}
          />
        </aside>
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
