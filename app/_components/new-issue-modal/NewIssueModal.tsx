"use client"

import { useState, type FormEvent } from "react"
import { ChevronLeft, CircleAlert, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { DEPARTMENT_LABELS, MOCK_ISSUE_PEOPLE } from "@/app/_lib/issues/issue-detail-mock"
import { MOCK_CUSTOMERS } from "@/app/_lib/issues/mock-config"
import { MOCK_PROJECTS } from "@/app/_lib/issues/projects-mock"
import { createMockIssue } from "@/app/_lib/issues/use-created-issues"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { MOCK_BOARD_STATUSES } from "@/app/_lib/issues/department-board-mock"
import { useSession } from "@/app/_providers/session-provider"
import { emptyDraft, missingValuesOf, toNewIssue, typeFieldsOf, type IssueDraft } from "./issue-draft"
import { IssueFormStep, type IssueFormOptions } from "./IssueFormStep"
import { IssueTypeStep } from "./IssueTypeStep"

const FORM_ID = "new-issue-form"

// MOCK: the API has no customers, people-per-department, projects or labels for issues yet.
const FORM_OPTIONS: IssueFormOptions = {
  customers: MOCK_CUSTOMERS,
  people: MOCK_ISSUE_PEOPLE,
  projects: MOCK_PROJECTS.map((project) => ({ id: project.id, name: project.name, memberCount: project.members.length })),
  labels: DEPARTMENT_LABELS,
}

type Ref = { id: number, name: string }

type NewIssueModalProps = {
  open: boolean
  onClose: () => void
  /** The departments the user can create issues in; never empty. */
  departments: Ref[]
  /** Pre-filled from a department or project page. With a single type to pick, step 1 is skipped. */
  departmentId?: number
  /** Pre-filled from a project page. */
  project?: Ref | null
}

/**
 * Creates an issue in two steps: its home department and type, then the type's
 * form. Reads mock configuration and saves to the mock store until the API has issue endpoints.
 */
export const NewIssueModal = ({ open, onClose, departments, departmentId: initialDepartmentId, project = null }: NewIssueModalProps) => {
  const t = useTranslations("newIssueModal")
  const tDialog = useTranslations("dialog")
  const { user } = useSession()
  const { openIssue } = useIssueDrawerQueryState()
  const { toast, show, dismiss } = useToast()

  const [departmentId, setDepartmentId] = useState(initialDepartmentId)
  const [typeId, setTypeId] = useState<number | null>(null)
  const [continued, setContinued] = useState(false)
  const [draft, setDraft] = useState<IssueDraft>(() => emptyDraft(project))
  const [showErrors, setShowErrors] = useState(false)
  const [createAnother, setCreateAnother] = useState(false)
  /** The last issue made with "Create another" on, confirmed in the footer: a toast would sit behind the dialog. */
  const [lastCreated, setLastCreated] = useState<string | null>(null)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setDepartmentId(initialDepartmentId)
      setTypeId(null)
      setContinued(false)
      setDraft(emptyDraft(project))
      setShowErrors(false)
      setCreateAnother(false)
      setLastCreated(null)
    }
  }

  const department = departments.find((candidate) => candidate.id === departmentId) ?? departments[0]
  const { issueTypes, fields } = useDepartmentIssueTypes(department.id)
  // TODO(phase 2): the department's real statuses, once issues are saved to the API: a mock issue
  // has to start in a mock status to show on the mock board
  const statuses = MOCK_BOARD_STATUSES
  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)
  const type = activeTypes.find((candidate) => candidate.id === typeId) ?? activeTypes[0]
  // Nothing to choose in step 1: the department came pre-filled (or is the only one) and has a single type.
  const prefilled = departments.length === 1 || departments.some((candidate) => candidate.id === initialDepartmentId)
  const skipTypeStep = prefilled && activeTypes.length === 1
  const onForm = type !== undefined && (continued || skipTypeStep)

  const typeFields = type ? typeFieldsOf(type, fields) : []
  const missing = type ? missingValuesOf(draft, type, typeFields) : []
  const blocked = showErrors && missing.length > 0

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!type) {
      return
    }
    if (missing.length > 0) {
      setShowErrors(true)
      return
    }
    // Every department keeps at least one Open status: new issues start in the first.
    const { id, name, kind } = statuses.find((status) => status.kind === "OPEN") ?? statuses[0]
    const issue = createMockIssue(
      toNewIssue(draft, { department, type, typeFields, status: { id, name, kind }, projects: FORM_OPTIONS.projects }),
      user?.name ?? "",
      type.sla ? type.slaTargets : null,
    )
    if (createAnother) {
      setDraft({ ...emptyDraft(null), projectId: draft.projectId })
      setShowErrors(false)
      setLastCreated(issue.title)
      return
    }
    onClose()
    show(t("created", { title: issue.title }), { label: t("open"), onAction: () => openIssue(issue.id) })
  }

  const typeStepFooter = (
    <>
      <Button variant="secondary" onClick={onClose}>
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
        {blocked ? (
          <span className="flex items-center gap-1.5 text-red-700 dark:text-red-400">
            <CircleAlert aria-hidden className="size-3.5 shrink-0" />
            {t("missing", { count: missing.length })}
          </span>
        ) : (
          lastCreated && <span className="text-zinc-500 dark:text-zinc-400">{t("created", { title: lastCreated })}</span>
        )}
      </p>
      <Checkbox
        id="new-issue-create-another"
        label={t("createAnother")}
        checked={createAnother}
        onChange={(event) => setCreateAnother(event.target.checked)}
      />
      <Button variant="secondary" onClick={onClose}>
        {tDialog("cancel")}
      </Button>
      <Button type="submit" form={FORM_ID} icon={Plus} disabled={blocked}>
        {t("create")}
      </Button>
    </div>
  )

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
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
            department={department}
            type={type}
            typeFields={typeFields}
            draft={draft}
            onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
            options={FORM_OPTIONS}
            missing={showErrors ? missing : []}
            onSubmit={handleSubmit}
          />
        ) : (
          <IssueTypeStep
            departments={departments}
            departmentId={department.id}
            onDepartmentChange={(id) => {
              setDepartmentId(id)
              setTypeId(null)
            }}
            issueTypes={activeTypes}
            typeId={type?.id ?? 0}
            onTypeChange={setTypeId}
          />
        )}
      </Modal>
      <Toast toast={toast} onDismiss={dismiss} />
    </>
  )
}
