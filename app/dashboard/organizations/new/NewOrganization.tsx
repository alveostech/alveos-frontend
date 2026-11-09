"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { CreationDraftChat } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { OrganizationProposalEditor } from "@/app/_components/organization-proposal-editor/OrganizationProposalEditor"
import { useCreationDraft } from "@/app/_hooks/use-creation-draft"
import type { OrganizationProposal } from "@/app/_lib/creation-drafts/creation-drafts"
import { useSession } from "@/app/_providers/session-provider"

const ALERT_CLASSES = "mb-3 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-sm text-red-400"

const EMPTY_PROPOSAL: OrganizationProposal = { name: null, description: "", departments: [], people: [], projects: [] }

// the person's open draft, or a new one: module level, so the hook loads it once
const startOrganizationDraft = async() => {
  try {
    const { status, data } = await client.creationDrafts.createOrganizationDraft({})
    return status === 200 ? data : null
  } catch {
    return null
  }
}

/**
 * Creates an organization from files and a conversation: the model reads what's shared and fills the proposal,
 * asking for what's missing; the person edits it, ticks whom to invite, and creates it. The files and a summary
 * then open its knowledge base.
 */
export const NewOrganization = () => {
  const t = useTranslations("newOrganization")
  const router = useRouter()
  const { refresh, setActiveOrganizationId } = useSession()
  const draft = useCreationDraft(startOrganizationDraft)
  const [invite, setInvite] = useState<string[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createFailed, setCreateFailed] = useState(false)

  const proposal = draft.draft?.organizationProposal ?? EMPTY_PROPOSAL
  const missingName = !proposal.name?.trim()

  const create = async() => {
    if (!draft.draft || missingName) {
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
      setActiveOrganizationId(data.organizationId)
      refresh()
      router.push("/dashboard/knowledge-base")
    } catch {
      setCreateFailed(true)
    } finally {
      setCreating(false)
    }
  }

  return (
    <DashboardPage
      title={t("title")}
      fillViewport
      headerActions={(
        <Button size="sm" loading={creating} disabled={!draft.draft || draft.answering || draft.uploading} onClick={() => void create()}>
          {t("create")}
        </Button>
      )}
    >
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
        <aside aria-label={t("proposal")} className="min-h-0 overflow-y-auto rounded-2xl border border-white/10 p-4">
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
    </DashboardPage>
  )
}
