"use client"

import type { FormEvent } from "react"
import { Upload } from "lucide-react"
import { useTranslations } from "next-intl"
import { Callout } from "@/app/_components/callout/Callout"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Textarea } from "@/app/_components/input/Textarea"
import { PersonField } from "@/app/_components/issue-detail/IssuePropertyFields"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { ISSUE_PRIORITIES, type PersonRef } from "@/app/_lib/issues/types"
import type { IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { IssueCustomFieldInput } from "./IssueCustomFieldInput"
import type { IssueDraft, MissingValue, TypeField } from "./issue-draft"

/** What the form's pickers offer, from the department. */
export type IssueFormOptions = {
  /** The department's members, who can be assigned. */
  people: PersonRef[]
  /** Labels already in use in the department. */
  labels: string[]
}

type IssueFormStepProps = {
  formId: string
  type: IssueTypeConfig
  typeFields: TypeField[]
  draft: IssueDraft
  onChange: (patch: Partial<IssueDraft>) => void
  options: IssueFormOptions
  /** The issue's home department, for who sees an issue outside any project. */
  departmentName: string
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
  departmentName,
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
        {/* TODO: a customer picker, once the API has customers: it stores the requester's name for now */}
        {type.requester && (
          <Input
            id="new-issue-requester"
            label={tProperties("requester")}
            required
            placeholder={t("requesterPlaceholder")}
            value={draft.requester}
            onChange={(event) => onChange({ requester: event.target.value })}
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
          caption={
            pickedProject
              ? t("projectVisibility", { count: pickedProject.members.length })
              : t("departmentVisibility", { department: departmentName })
          }
          options={[
            { value: "", label: tProperties("none") },
            ...(projects ?? []).map((project) => ({ value: String(project.id), label: project.name })),
          ]}
          value={draft.projectId}
          onChange={(projectId) => onChange({ projectId })}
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
