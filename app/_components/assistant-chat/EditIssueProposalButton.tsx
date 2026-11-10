"use client"

import { useState } from "react"
import { PencilLine } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { NewIssueModal } from "@/app/_components/new-issue-modal/NewIssueModal"
import { draftFromProposal, type CreateIssueBody } from "@/app/_components/new-issue-modal/issue-draft"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import type { AssistantIssueEdits } from "@/app/_lib/assistant/assistant-actions"
import type { AssistantAction } from "@/app/_lib/assistant/ask-assistant-stream"
import { useOrganizationPeople } from "@/app/_lib/issues/use-organization-people"

type EditIssueProposalButtonProps = {
  action: AssistantAction
  disabled?: boolean
  /** Confirms the proposal as edited; `false` when the API refused or couldn't be reached. */
  onConfirm: (issue: AssistantIssueEdits) => Promise<boolean>
}

/** The form's `createIssue` body, as the edits the proposal is confirmed with. */
const toEdits = (body: CreateIssueBody): AssistantIssueEdits => ({
  departmentId: body.handler.targetDepartmentId,
  typeId: body.typeId,
  title: body.title,
  description: body.description ?? "",
  priority: body.priority,
  assigneeId: body.assigneeId ?? null,
  due: body.due,
  labels: body.labels,
  requesterName: body.requesterName ?? null,
  projectId: body.projectId ?? null,
  fields: body.fields,
  checklist: body.checklist,
})

type EditorProps = EditIssueProposalButtonProps & { issue: AssistantIssueEdits }

/** The button and the form, once asked for: what the form needs loads then, the button waiting on it. */
const IssueProposalEditor = ({ action, issue, disabled, onConfirm }: EditorProps) => {
  const t = useTranslations("assistantChat.actions")
  const followerCandidates = useOrganizationPeople()
  // `null` while it loads
  const reachable = useReachableDepartments()
  const departments = reachable && [...reachable].sort((a, b) => a.name.localeCompare(b.name))
  // asked for with the first click: the form opens once the departments are in
  const [open, setOpen] = useState(true)

  return (
    <>
      {action.status === "PROPOSED" && (
        <Button variant="ghost" size="sm" icon={PencilLine} loading={open && !departments} disabled={disabled} onClick={() => setOpen(true)}>
          {t("edit")}
        </Button>
      )}
      {departments && departments.length > 0 && (
        <NewIssueModal
          open={open}
          onClose={() => setOpen(false)}
          departments={departments}
          followerCandidates={followerCandidates}
          proposal={{
            departmentId: issue.departmentId,
            typeId: issue.typeId,
            draft: draftFromProposal({
              ...issue,
              assignee: issue.assigneeId === null ? null : { id: issue.assigneeId, name: action.preview.assignee ?? "" },
            }),
            onSubmit: (body) => onConfirm(toEdits(body)),
          }}
        />
      )}
    </>
  )
}

/**
 * "Edit" on a create-issue proposal of Alvy's: the New issue form, filled in with it, where every field can
 * change; submitting it confirms the proposal as edited.
 */
export const EditIssueProposalButton = (props: EditIssueProposalButtonProps) => {
  const t = useTranslations("assistantChat.actions")
  // set with the first click: from then on the editor stays mounted, so what the form needs loads once
  const [issue, setIssue] = useState<AssistantIssueEdits | null>(null)

  if (issue) {
    return <IssueProposalEditor {...props} issue={issue} />
  }
  if (props.action.status !== "PROPOSED" || !props.action.issue) {
    return null
  }
  const proposed = props.action.issue
  return (
    <Button variant="ghost" size="sm" icon={PencilLine} disabled={props.disabled} onClick={() => setIssue(proposed)}>
      {t("edit")}
    </Button>
  )
}
