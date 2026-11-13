"use client"

import { useCallback, useEffect, useRef } from "react"
import { FileText, MessageSquareText, Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { CreationDraftChat, type CreationDraftSuggestion } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { useCreationDraft } from "@/app/_hooks/use-creation-draft"
import type { CreationDraft, ProjectProposal } from "@/app/_lib/creation-drafts/creation-drafts"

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
  /** The form as the person edited it, null until they do: saved in the draft, so the model starts from it. */
  formProposal: ProjectProposal | null
}

/**
 * The left side of the project modal: files and a conversation with Alvy, which fills the form beside it as
 * it finds the project's name, lead, dates and people. Dark-only, like Alvy's chat.
 */
export const ProjectFromFiles = ({ departmentId, onDraft, onProposal, formProposal }: ProjectFromFilesProps) => {
  const t = useTranslations("projectCreateModal")
  // One draft per mount, even when the effect asking for it runs twice (React's strict mode, in development):
  // a second call would create a second draft, never discarded.
  const starting = useRef<Promise<CreationDraft | null> | null>(null)
  const start = useCallback(() => {
    starting.current ??= client.creationDrafts.createProjectDraft({ handler: { targetDepartmentId: departmentId } })
      .then(({ status, data }) => (status === 200 ? data : null), () => null)
    return starting.current
  }, [departmentId])
  const draft = useCreationDraft(start)
  const { answering, uploading, send, editProposal } = draft
  const messageCount = draft.messages.length
  const unsentFiles = draft.unsentFileIds.length

  // Files shared before anything is said are what the person wants the project made from: read at once, without
  // waiting for a message. Only the first time: after that, files go with the person's next message.
  const autoSent = useRef(false)
  useEffect(() => {
    if (autoSent.current || messageCount > 0 || unsentFiles === 0 || uploading || answering) {
      return
    }
    autoSent.current = true
    void send("")
  }, [messageCount, unsentFiles, uploading, answering, send])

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

  // The person's edits of the form go to the draft, so the model starts from them (e.g. the lead they picked).
  // Only when the form changes: never because an answer ended, which would put the form back over the model's
  // proposal before the form has taken it. Not while the model answers (it may be changing the proposal), nor
  // before the draft is there.
  const formKey = formProposal ? JSON.stringify(formProposal) : null
  const savedKey = useRef<string | null>(null)
  useEffect(() => {
    if (!formProposal || draftId === undefined || answering || formKey === savedKey.current) {
      return
    }
    savedKey.current = formKey
    // already in the form: not to be applied back to it
    applied.current = formProposal
    editProposal({ projectProposal: formProposal })
  // formProposal is read through formKey, whose object changes on every render; editProposal changes with the draft
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formKey, draftId])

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
