"use client"

import { useState, type FormEvent } from "react"
import { Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import { Callout } from "@/app/_components/callout/Callout"
import { FollowersField, type FollowerCandidate } from "@/app/_components/followers-field/FollowersField"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Textarea } from "@/app/_components/input/Textarea"
import { ChecklistItemModal } from "@/app/_components/issue-detail/ChecklistItemModal"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { SimilarIssueList } from "@/app/_components/similar-issues/SimilarIssueList"
import { ISSUE_PRIORITIES, type IssueChecklistEntry, type PersonRef } from "@/app/_lib/issues/types"
import type { IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { usePossibleDuplicates } from "@/app/_lib/issues/use-similar-issues"
import { IssueCustomFieldInput } from "./IssueCustomFieldInput"
import type { IssueDraft, MissingValue, TypeField } from "./issue-draft"
import { NewIssueChecklist } from "./NewIssueChecklist"

/** What the form's pickers offer, from the department. */
export type IssueFormOptions = {
  /** The department's members, who can be assigned. */
  people: PersonRef[]
  /** Labels already in use in the department. */
  labels: string[]
  /** The organization's people, who can follow the issue. */
  followers: FollowerCandidate[]
}

type IssueFormStepProps = {
  formId: string
  type: IssueTypeConfig
  typeFields: TypeField[]
  draft: IssueDraft
  onChange: (patch: Partial<IssueDraft>) => void
  options: IssueFormOptions
  /** The issue's home department, for who sees an issue outside any project. */
  department: { id: number, name: string }
  /** Required values left empty; flagged only once a submit has failed. */
  missing: MissingValue[]
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

/** Step 2 of New issue: the fields every issue has, then the type's own. */
export const IssueFormStep = ({
  formId,
  type,
  typeFields,
  draft,
  onChange,
  options,
  department,
  missing,
  onSubmit,
}: IssueFormStepProps) => {
  const t = useTranslations("newIssueModal.form")
  const tPriority = useTranslations("issuePriority")
  const tProperties = useTranslations("issueDetail.properties")
  const errorOf = (value: MissingValue) => (missing.includes(value) ? t("requiredError") : undefined)
  const slaTargets = type.slaTargets[draft.priority]
  const { projects } = useProjects("mine")
  const pickedProject = projects?.find((project) => String(project.id) === draft.projectId)
  const duplicates = usePossibleDuplicates(department.id, draft.title, draft.description)
  // The item in the modal, kept after closing so the form doesn't empty while it fades out.
  const [editingItem, setEditingItem] = useState<IssueChecklistEntry | null>(null)
  const [itemModalOpen, setItemModalOpen] = useState(false)

  return (
    <>
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {/* MOCK: UI only until sources can be processed; the file will become the issue's first source. */}
        <button
          type="button"
          className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-black/20 bg-zinc-50 px-3.5 py-3 text-left transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-line-strong dark:bg-white/5 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
        >
          <Upload aria-hidden className="size-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-black dark:text-zinc-50">{t("fillFromSource")}</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("fillFromSourceHint")}</span>
          </span>
        </button>

        <Input
          id="new-issue-title"
          label={t("title")}
          required
          value={draft.title}
          onChange={(event) => onChange({ title: event.target.value })}
          error={errorOf("title")}
        />
        <Textarea
          id="new-issue-description"
          label={t("description")}
          rows={3}
          value={draft.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
        {duplicates.length > 0 && (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50/60 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
            <p className="text-xs font-medium text-amber-900 dark:text-amber-300">{t("possibleDuplicates")}</p>
            <SimilarIssueList items={duplicates} newTab />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {/* TODO: a customer picker, once the API has customers: it stores the requester's name for now */}
          {type.requester && (
            <div className="sm:col-span-2">
              <Input
                id="new-issue-requester"
                label={tProperties("requester")}
                required
                placeholder={t("requesterPlaceholder")}
                value={draft.requester}
                onChange={(event) => onChange({ requester: event.target.value })}
                error={errorOf("requester")}
              />
            </div>
          )}
          {/* MOCK: several can be picked, but the API takes one assignee: only the first is saved. */}
          <MultiSelectSearchable
            id="new-issue-assignee"
            label={tProperties("assignee")}
            options={options.people.map((person) => ({ value: String(person.id), label: person.name }))}
            values={draft.assignees.map((person) => String(person.id))}
            onChange={(values) =>
              onChange({ assignees: values.flatMap((value) => options.people.filter((person) => String(person.id) === value)) })
            }
            placeholder={t("addAssignees")}
          />
          <DateInput id="new-issue-due" label={tProperties("due")} value={draft.due} onChange={(due) => onChange({ due })} />
          <Select
            id="new-issue-project"
            label={tProperties("project")}
            caption={
              pickedProject
                ? t("projectVisibility", { count: pickedProject.members.length })
                : t("departmentVisibility", { department: department.name })
            }
            options={[
              { value: "", label: tProperties("none") },
              ...(projects ?? []).map((project) => ({ value: String(project.id), label: project.name })),
            ]}
            value={draft.projectId}
            onChange={(projectId) => onChange({ projectId })}
          />
          <Select
            id="new-issue-priority"
            label={tProperties("priority")}
            caption={
              type.sla
                ? t("slaHint", {
                    priority: tPriority(`values.${draft.priority}`),
                    firstResponse: slaTargets.firstResponse,
                    resolution: slaTargets.resolution,
                  })
                : t("noSla")
            }
            options={ISSUE_PRIORITIES.map((priority) => ({
              value: priority,
              label: (
                <span className="flex items-center gap-2">
                  <PriorityBar priority={priority} size="sm" decorative />
                  {tPriority(`values.${priority}`)}
                </span>
              ),
            }))}
            value={draft.priority}
            onChange={(value) => {
              const priority = ISSUE_PRIORITIES.find((item) => item === value)
              if (priority) {
                onChange({ priority })
              }
            }}
          />
          {/* MOCK: UI only until the API has followers; the pick isn't sent and nobody is notified or shared with. */}
          <FollowersField
            id="new-issue-followers"
            people={options.followers}
            department={department}
            value={draft.followers}
            onChange={(followers) => onChange({ followers })}
          />
          <MultiSelectSearchable
            id="new-issue-labels"
            label={tProperties("labels")}
            options={options.labels.map((label) => ({ value: label, label }))}
            values={draft.labels}
            onChange={(labels) => onChange({ labels })}
            placeholder={t("addLabels")}
            creatable
          />
        </div>

        {/* MOCK: UI only until `createIssue` takes a checklist; the items aren't sent. */}
        <NewIssueChecklist
          id="new-issue-checklist"
          items={draft.checklist}
          people={options.people}
          onChange={(checklist) => onChange({ checklist })}
          onEditItem={(item) => {
            setEditingItem(item)
            setItemModalOpen(true)
          }}
        />

        {typeFields.length > 0 && (
          <section className="flex flex-col gap-3 border-t border-black/8 pt-4 dark:border-white/[.145]">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
              {tProperties("groups.fields", { type: type.name })}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {typeFields.map(({ field, required }) => (
                <IssueCustomFieldInput
                  key={field.id}
                  id={`new-issue-field-${field.id}`}
                  field={field}
                  required={required}
                  value={draft.fields[field.id]}
                  onChange={(value) => onChange({ fields: { ...draft.fields, [field.id]: value } })}
                  error={errorOf(field.id)}
                />
              ))}
            </div>
          </section>
        )}

        {!type.requester && !type.publicReplies && <Callout tone="accent">{t("internalNote")}</Callout>}
      </form>
      <ChecklistItemModal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        item={editingItem}
        people={options.people}
        onSave={(details) => {
          onChange({ checklist: draft.checklist.map((item) => (item.id === editingItem?.id ? { ...item, ...details } : item)) })
          setItemModalOpen(false)
        }}
      />
    </>
  )
}
