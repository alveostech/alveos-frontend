"use client"

import type { FormEvent } from "react"
import { Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Callout } from "@/app/_components/callout/Callout"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { PersonField } from "@/app/_components/issue-detail/IssuePropertyFields"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { ISSUE_PRIORITIES, type PersonRef } from "@/app/_lib/issues/types"
import type { IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"
import { IssueCustomFieldInput } from "./IssueCustomFieldInput"
import type { IssueDraft, MissingValue, TypeField } from "./issue-draft"

/** Where the form's options come from; mock lists until the API has them. */
export type IssueFormOptions = {
  customers: string[]
  people: PersonRef[]
  projects: { id: number, name: string, memberCount: number }[]
  /** Labels already in use in the department. */
  labels: string[]
}

type IssueFormStepProps = {
  formId: string
  department: { id: number, name: string }
  type: IssueTypeConfig
  typeFields: TypeField[]
  draft: IssueDraft
  onChange: (patch: Partial<IssueDraft>) => void
  options: IssueFormOptions
  /** Required values left empty; flagged only once a submit has failed. */
  missing: MissingValue[]
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

/** Step 2 of New issue: the fields every issue has, then the type's own. */
export const IssueFormStep = ({
  formId,
  department,
  type,
  typeFields,
  draft,
  onChange,
  options,
  missing,
  onSubmit,
}: IssueFormStepProps) => {
  const t = useTranslations("newIssueModal.form")
  const tPriority = useTranslations("issuePriority")
  const tProperties = useTranslations("issueDetail.properties")
  const errorOf = (value: MissingValue) => (missing.includes(value) ? t("requiredError") : undefined)
  const slaTargets = type.slaTargets[draft.priority]
  const project = options.projects.find((candidate) => String(candidate.id) === draft.projectId)

  return (
    <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {/* MOCK: UI only until sources can be processed; the file will become the issue's first source. */}
      <button
        type="button"
        className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-black/20 bg-zinc-50 px-3.5 py-3 text-left transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-[#34343c] dark:bg-white/5 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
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

      <div className="grid gap-4 sm:grid-cols-2">
        {type.requester && (
          <Select
            id="new-issue-requester"
            label={tProperties("requester")}
            required
            placeholder={t("chooseCustomer")}
            options={options.customers.map((customer) => ({
              value: customer,
              label: (
                <span className="flex items-center gap-1.5">
                  <Avatar name={customer} decorative />
                  {customer}
                </span>
              ),
            }))}
            value={draft.requester || undefined}
            onChange={(requester) => onChange({ requester })}
            error={errorOf("requester")}
          />
        )}
        <PersonField
          id="new-issue-assignee"
          variant="default"
          label={tProperties("assignee")}
          people={options.people}
          value={draft.assignee}
          onChange={(assignee) => onChange({ assignee })}
          noneLabel={tProperties("unassigned")}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        {/* The control is named by its own aria-label: this is the visible heading. */}
        <span aria-hidden className="text-sm font-medium text-black dark:text-zinc-50">
          {tProperties("priority")}
        </span>
        <SegmentedControl
          label={tProperties("priority")}
          size="lg"
          items={ISSUE_PRIORITIES.map((priority) => ({
            value: priority,
            label: tPriority(`values.${priority}`),
            leading: <PriorityBar priority={priority} size="sm" decorative />,
          }))}
          value={draft.priority}
          onChange={(priority) => onChange({ priority })}
        />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {type.sla
            ? t("slaHint", {
                priority: tPriority(`values.${draft.priority}`),
                firstResponse: slaTargets.firstResponse,
                resolution: slaTargets.resolution,
              })
            : t("noSla")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <DateInput id="new-issue-due" label={tProperties("due")} value={draft.due} onChange={(due) => onChange({ due })} />
        <Select
          id="new-issue-project"
          label={tProperties("project")}
          options={[
            { value: "", label: <span className="text-zinc-500 dark:text-zinc-400">{tProperties("none")}</span> },
            ...options.projects.map((candidate) => ({ value: String(candidate.id), label: candidate.name })),
          ]}
          value={draft.projectId}
          onChange={(projectId) => onChange({ projectId })}
          caption={
            project
              ? t("projectVisibility", { count: project.memberCount })
              : t("departmentVisibility", { department: department.name })
          }
        />
        <MultiSelectSearchable
          id="new-issue-labels"
          label={tProperties("labels")}
          options={options.labels.map((label) => ({ value: label, label }))}
          values={draft.labels}
          onChange={(labels) => onChange({ labels })}
          placeholder={t("addLabels")}
        />
      </div>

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
  )
}
