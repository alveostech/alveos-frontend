"use client"

import { useCallback, useEffect } from "react"
import { ClipboardCheck } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { CreationDraftChat } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { useCreationDraft } from "@/app/_hooks/use-creation-draft"
import type { ProjectProposal } from "@/app/_lib/creation-drafts/creation-drafts"

type ProjectFromFilesProps = {
  /** A department the person is an admin of: the draft's, for access (the lead is the model's or their choice). */
  departmentId: number
  /** The draft was created: the modal confirms it instead of creating the project directly. */
  onDraft: (draftId: number) => void
  /** Fills the form with what the model found, for the person to review. */
  onApply: (proposal: ProjectProposal) => void
}

/**
 * The "start from files" side of the project modal: files and a conversation with the model, which fills a
 * proposal; the person then reviews it in the form. Kept mounted while the form shows, so nothing is lost.
 */
export const ProjectFromFiles = ({ departmentId, onDraft, onApply }: ProjectFromFilesProps) => {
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

  return (
    <div className="flex flex-col gap-3">
      {draft.failure === "load" && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t("fromFiles.loadFailed")}</p>}
      <CreationDraftChat
        className="h-[26rem]"
        intro={t("fromFiles.intro")}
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
      <div className="flex items-center gap-3">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {proposal?.name ? t("fromFiles.found", { name: proposal.name, count: proposal.members.length }) : t("fromFiles.nothingYet")}
        </span>
        <Button
          variant="secondary"
          icon={ClipboardCheck}
          className="ml-auto"
          disabled={!proposal || draft.answering}
          onClick={() => proposal && onApply(proposal)}
        >
          {t("fromFiles.review")}
        </Button>
      </div>
    </div>
  )
}
