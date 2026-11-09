"use client"

import { useCallback, useEffect, useRef } from "react"
import { FileText, MessageSquareText, Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { CreationDraftChat, type CreationDraftSuggestion } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { useCreationDraft } from "@/app/_hooks/use-creation-draft"
import type { ProjectProposal } from "@/app/_lib/creation-drafts/creation-drafts"

type ProjectFromFilesProps = {
  /** A department the person is an admin of: the draft's, for access (the lead is the model's or their choice). */
  departmentId: number
  /** The draft was created: the modal confirms it instead of creating the project directly. */
  onDraft: (draftId: number) => void
  /**
   * The model proposed something new, once its answer is written: the form takes what changed since
   * `previous` (null the first time), leaving the person's other edits alone.
   */
  onProposal: (proposal: ProjectProposal, previous: ProjectProposal | null) => void
}

/**
 * The left side of the project modal: files and a conversation with Alvy, which fills the form beside it as
 * it finds the project's name, lead, dates and people. Dark-only, like Alvy's chat.
 */
export const ProjectFromFiles = ({ departmentId, onDraft, onProposal }: ProjectFromFilesProps) => {
  const t = useTranslations("projectCreateModal")
  const start = useCallback(async() => {
    try {
      const { status, data } = await client.creationDrafts.createProjectDraft({ handler: { targetDepartmentId: departmentId } })
      return status === 200 ? data : null
    } catch {
      return null
    }
  }, [departmentId])
  const draft = useCreationDraft(start)

  const draftId = draft.draft?.id
  useEffect(() => {
    if (draftId !== undefined) {
      onDraft(draftId)
    }
  }, [draftId, onDraft])

  const proposal = draft.draft?.projectProposal ?? null

  // the last proposal sent to the form: a new one goes once the answer is written, not while it streams
  const applied = useRef<ProjectProposal | null>(null)
  useEffect(() => {
    if (draft.answering || !proposal || JSON.stringify(proposal) === JSON.stringify(applied.current)) {
      return
    }
    onProposal(proposal, applied.current)
    applied.current = proposal
  }, [proposal, draft.answering, onProposal])

  const suggestions: CreationDraftSuggestion[] = [
    { key: "upload", label: t("fromFiles.suggestions.upload"), icon: Upload, attach: true },
    { key: "describe", label: t("fromFiles.suggestions.describe.label"), icon: MessageSquareText, fill: t("fromFiles.suggestions.describe.fill") },
    { key: "brief", label: t("fromFiles.suggestions.brief.label"), icon: FileText, fill: t("fromFiles.suggestions.brief.fill") },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface-sunken dark:bg-black">
      {draft.failure === "load" && <p role="alert" className="px-6 pt-4 text-sm text-red-700 dark:text-red-400">{t("fromFiles.loadFailed")}</p>}
      <CreationDraftChat
        className="min-h-0 flex-1"
        heading={t("fromFiles.heading")}
        intro={t("fromFiles.intro")}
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
      {draft.messages.length > 0 && (
        <p role="status" className="shrink-0 px-6 pb-3 text-xs text-zinc-500 dark:text-zinc-400">
          {proposal?.name ? t("fromFiles.found", { name: proposal.name, count: proposal.members.length }) : t("fromFiles.nothingYet")}
        </p>
      )}
    </div>
  )
}
