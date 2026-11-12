"use client"

import { useState, type FormEvent } from "react"
import { ChevronLeft, CircleAlert, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import type { FollowerCandidate } from "@/app/_components/followers-field/FollowersField"
import { Modal } from "@/app/_components/dialog/Modal"
import { useDiscardGuard } from "@/app/_components/dialog/use-discard-guard"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { useToast } from "@/app/_components/toast/Toast"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { notifyIssuesChanged } from "@/app/_lib/issues/issue-events"
import { SourceFilePicker } from "./SourceFilePicker"
import { useSourceFile } from "./use-source-file"
import { useDepartmentFilterOptions } from "@/app/_lib/issues/use-department-filter-options"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useProjects } from "@/app/_lib/issues/use-projects"
import client from "@/sdk/client"
import { applyIssueProposal, emptyDraft, missingValuesOf, toCreateIssueBody, type CreateIssueBody, type IssueDraft, typeFieldsOf } from "./issue-draft"
import { IssueFormStep } from "./IssueFormStep"
import { IssueTypeStep } from "./IssueTypeStep"

const FORM_ID = "new-issue-form"

type Ref = { id: number, name: string }

type NewIssueModalProps = {
  open: boolean
  onClose: () => void
  /** The departments the user can create issues in; never empty. */
  departments: Ref[]
  /** The organization's people, who can follow the issue. */
  followerCandidates: FollowerCandidate[]
  /** Pre-filled from a department or project page. With a single type to pick, step 1 is skipped. */
  departmentId?: number
  /** Pre-filled from a project page or the issues filtered by a project. With no `departmentId`, it picks the department too. */
  projectId?: number | null
  /**
   * An issue proposed elsewhere (e.g. by Alvy), edited here: the form opens filled in with it, and
   * `onSubmit` makes the issue instead of `createIssue` (`false` when it was refused). No file, no "Create another".
   */
  proposal?: IssueProposalSource
}

export type IssueProposalSource = {
  departmentId: number
  typeId: number
  draft: IssueDraft
  onSubmit: (body: CreateIssueBody) => Promise<boolean>
}

/**
 * Creates an issue in two steps: its home department and type, then the type's form.
 * Listings on the page load again once it's saved.
 */
export const NewIssueModal = ({ open, onClose, departments, followerCandidates, departmentId: givenDepartmentId, projectId = null, proposal }: NewIssueModalProps) => {
  const t = useTranslations("newIssueModal")
  const tDialog = useTranslations("dialog")
  const { openIssue } = useIssueDrawerQueryState()
  const { show } = useToast()
  const { projects } = useProjects("mine")
  // with only a project: its first department the user can create issues in, the lead one first
  const projectDepartmentId = projectId === null
    ? undefined
    : projects?.find((candidate) => candidate.id === projectId)?.departments.find(({ id }) => departments.some((candidate) => candidate.id === id))?.id
  const initialDepartmentId = givenDepartmentId ?? projectDepartmentId

  // as on each opening below: it may be mounted open. The project's department is picked at render, as projects may still be loading
  const [departmentId, setDepartmentId] = useState(proposal?.departmentId ?? givenDepartmentId)
  const [typeId, setTypeId] = useState<number | null>(proposal?.typeId ?? null)
  const [continued, setContinued] = useState(proposal !== undefined)
  const [draft, setDraft] = useState<IssueDraft>(() => proposal?.draft ?? emptyDraft(projectId))
  const [showErrors, setShowErrors] = useState(false)
  const [createAnother, setCreateAnother] = useState(false)
  /** The message for the last issue made with "Create another" on, shown in the footer: a toast would sit behind the dialog. */
  const [lastCreated, setLastCreated] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [failed, setFailed] = useState(false)
  // Something was typed or picked since the form opened (or since the last issue was created): closing asks first.
  const [edited, setEdited] = useState(false)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setDepartmentId(proposal?.departmentId ?? givenDepartmentId)
      setTypeId(proposal?.typeId ?? null)
      // a proposal already has its department and type: straight to its form
      setContinued(proposal !== undefined)
      setDraft(proposal?.draft ?? emptyDraft(projectId))
      setShowErrors(false)
      setCreateAnother(false)
      setLastCreated(null)
      setFailed(false)
      setEdited(false)
    }
  }

  const department = departments.find((candidate) => candidate.id === (departmentId ?? initialDepartmentId)) ?? departments[0]
  const { issueTypes, fields } = useDepartmentIssueTypes(department.id)
  const { members, labels } = useDepartmentFilterOptions(department.id)
  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)
  const type = activeTypes.find((candidate) => candidate.id === typeId) ?? activeTypes[0]
  // Nothing to choose in step 1: the department came pre-filled (or is the only one) and has a single type.
  const prefilled = departments.length === 1 || departments.some((candidate) => candidate.id === initialDepartmentId)
  const skipTypeStep = prefilled && activeTypes.length === 1
  const onForm = type !== undefined && (continued || skipTypeStep)

  const typeFields = type ? typeFieldsOf(type, fields) : []
  const missing = type ? missingValuesOf(draft, type, typeFields) : []
  const blocked = showErrors && missing.length > 0

  // what the AI read in the picked file fills in the fields still empty
  const sourceFile = useSourceFile((proposal) => {
    if (type) {
      setDraft((current) => applyIssueProposal(current, proposal, type, typeFields, members))
    }
  })
  // its id is the draft createIssue takes: known once uploaded
  const uploading = sourceFile.source?.phase === "uploading"

  const close = () => {
    sourceFile.drop()
    setEdited(false)
    onClose()
  }
  const { requestClose, discardModal } = useDiscardGuard(open && (edited || sourceFile.source !== null), close)

  const handleSubmit = async(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!type || submitting || uploading) {
      return
    }
    if (missing.length > 0) {
      setShowErrors(true)
      return
    }
    setSubmitting(true)
    setFailed(false)
    try {
      // with the picked file's draft: the file becomes the issue's first source, the AI reviewing it in the background
      const body = toCreateIssueBody(draft, type, typeFields, department.id, sourceFile.source?.draftId ?? null)
      if (proposal) {
        if (await proposal.onSubmit(body)) {
          close()
        } else {
          setFailed(true)
        }
        return
      }
      const { status, data: issue } = await client.issues.createIssue(body)
      if (status !== 200) {
        setFailed(true)
        return
      }
      sourceFile.release()
      notifyIssuesChanged()
      const created = t("created", { title: issue.title })
      if (createAnother) {
        setDraft({ ...emptyDraft(null), projectId: draft.projectId })
        setShowErrors(false)
        setLastCreated(created)
        setEdited(false)
        return
      }
      close()
      show(created,{ label: t("open"), onAction: () => openIssue(issue.id) })
    } catch {
      setFailed(true)
    } finally {
      setSubmitting(false)
    }
  }

  const typeStepFooter = (
    <>
      <Button variant="secondary" onClick={requestClose}>
        {tDialog("cancel")}
      </Button>
      <Button disabled={!type} onClick={() => setContinued(true)}>
        {t("continue")}
      </Button>
    </>
  )

  const formFooter = (
    <div className="flex w-full flex-wrap items-center justify-end gap-3">
      {!skipTypeStep && (
        <Button variant="ghost" icon={ChevronLeft} onClick={() => setContinued(false)}>
          {t("back")}
        </Button>
      )}
      <p aria-live="polite" className="mr-auto text-xs">
        {blocked || failed ? (
          <span className="flex items-center gap-1.5 text-red-700 dark:text-red-400">
            <CircleAlert aria-hidden className="size-3.5 shrink-0" />
            {blocked ? t("missing", { count: missing.length }) : t("createError")}
          </span>
        ) : (
          lastCreated && <span className="text-zinc-500 dark:text-zinc-400">{lastCreated}</span>
        )}
      </p>
      {!proposal && (
        <Checkbox
          id="new-issue-create-another"
          label={t("createAnother")}
          checked={createAnother}
          onChange={(event) => setCreateAnother(event.target.checked)}
        />
      )}
      <Button variant="secondary" onClick={requestClose}>
        {tDialog("cancel")}
      </Button>
      <Button type="submit" form={FORM_ID} icon={Plus} disabled={blocked || uploading} loading={submitting}>
        {t("create")}
      </Button>
    </div>
  )

  return (
    <>
      <Modal
        open={open}
        onClose={requestClose}
        size="lg"
        title={
          onForm ? (
            <span className="flex items-center gap-2">
              {t("title")}
              <IssueTypeBadge color={type.color}>{type.name}</IssueTypeBadge>
            </span>
          ) : (
            t("title")
          )
        }
        description={
          onForm
            ? skipTypeStep
              ? department.name
              : t("formStep", { department: department.name })
            : t("typeStepDescription")
        }
        footer={onForm ? formFooter : typeStepFooter}
      >
        {onForm ? (
          <IssueFormStep
            formId={FORM_ID}
            type={type}
            typeFields={typeFields}
            draft={draft}
            onChange={(patch) => {
              setEdited(true)
              setDraft((current) => ({ ...current, ...patch }))
            }}
            options={{ people: members, labels, followers: followerCandidates }}
            department={department}
            missing={showErrors ? missing : []}
            onSubmit={(event) => void handleSubmit(event)}
            sourcePicker={proposal ? null : (
              <SourceFilePicker
                source={sourceFile.source}
                onPick={(file) => void sourceFile.pick(file, department.id, type.id)}
                onRemove={sourceFile.drop}
                onRetry={() => sourceFile.reanalyze(type.id)}
              />
            )}
          />
        ) : (
          <IssueTypeStep
            departments={departments}
            departmentId={department.id}
            onDepartmentChange={(id) => {
              // the file's draft belongs to the department it was picked in
              sourceFile.drop()
              setDepartmentId(id)
              setTypeId(null)
            }}
            issueTypes={activeTypes}
            typeId={type?.id ?? 0}
            onTypeChange={(id) => {
              setTypeId(id)
              // read again for the new type's fields
              sourceFile.reanalyze(id)
            }}
          />
        )}
      </Modal>
      {discardModal}
    </>
  )
}
