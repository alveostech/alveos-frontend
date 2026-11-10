"use client"

import { useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { FollowersAvatars } from "@/app/_components/followers-field/FollowersAvatars"
import type { FollowersValue } from "@/app/_components/followers-field/FollowersPicker"
import type { FieldVariant } from "@/app/_components/input/FieldChrome"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { StatusKindDot } from "@/app/_components/issue-fields/StatusKindBadge"
import { ReopenIssueModal } from "@/app/_components/reopen-issue-modal/ReopenIssueModal"
import { isReopening, useCanReopen } from "@/app/_lib/issues/reopen"
import {
  ISSUE_PRIORITIES,
  type IssueDetail,
  type IssueEdit,
  type IssueEditOptions,
  type IssueFieldValue,
  type IssueStatus,
  type PersonRef,
} from "@/app/_lib/issues/types"
import { useOrganizationPeople } from "@/app/_lib/issues/use-organization-people"
import { useProjects } from "@/app/_lib/issues/use-projects"

/** The value of a person `Select` for "nobody". */
const UNASSIGNED = ""

// Each control sits next to its label in a properties list, which names it
// through `<label htmlFor={id}>`: none of them shows a label of its own.
type PropertyFieldProps = {
  /** The control's id, for the property's label. */
  id: string
  issue: IssueDetail
  options: IssueEditOptions
  onEdit: (edit: IssueEdit) => void
}

/**
 * The issue's status. A closed issue is reopened (out of Done) only by its assignee, its creator or an admin,
 * who say why first; everyone else is offered the Done statuses only.
 */
export const StatusField = ({ id, issue, options, onEdit }: PropertyFieldProps) => {
  const canReopen = useCanReopen()
  // the status picked out of Done, waiting for the reason; kept apart from the open flag for the exit animation
  const [reopening, setReopening] = useState<IssueStatus | null>(null)
  const [reopenOpen, setReopenOpen] = useState(false)
  const statuses = issue.status.kind === "DONE" && !canReopen(issue)
    ? options.statuses.filter((status) => status.kind === "DONE")
    : options.statuses

  return (
    <>
      <Select
        id={id}
        size="sm"
        variant="inline"
        options={statuses.map((status) => ({
          value: String(status.id),
          label: (
            <span className="flex items-center gap-1.5">
              <StatusKindDot kind={status.kind} />
              {status.name}
            </span>
          ),
        }))}
        value={String(issue.status.id)}
        onChange={(value) => {
          const status = statuses.find((item) => String(item.id) === value)
          if (!status) {
            return
          }
          if (isReopening(issue.status.kind, status.kind)) {
            setReopening(status)
            setReopenOpen(true)
            return
          }
          onEdit({ kind: "status", status })
        }}
      />
      {reopening && (
        <ReopenIssueModal
          key={`${issue.id}-${reopening.id}`}
          open={reopenOpen}
          onClose={() => setReopenOpen(false)}
          issueTitle={issue.title}
          onConfirm={(reopenReason) => {
            setReopenOpen(false)
            onEdit({ kind: "status", status: reopening, reopenReason })
          }}
        />
      )}
    </>
  )
}

/** The value of the project `Select` for "no project". */
const NO_PROJECT = ""

/** Moves the issue into one of the user's projects, or out of its own. */
export const ProjectField = ({ id, issue, onEdit }: Omit<PropertyFieldProps, "options">) => {
  const t = useTranslations("issueDetail.properties")
  const { projects } = useProjects("mine")
  const mine = (projects ?? []).map(({ id: projectId, name }) => ({ id: projectId, name }))
  // Not one of the user's (e.g. seen as an admin): it still has to show.
  const choices = issue.project && !mine.some((project) => project.id === issue.project?.id) ? [...mine, issue.project] : mine
  return (
    <Select
      id={id}
      size="sm"
      variant="inline"
      options={[
        { value: NO_PROJECT, label: t("none") },
        ...choices.map((project) => ({ value: String(project.id), label: project.name })),
      ]}
      value={issue.project ? String(issue.project.id) : NO_PROJECT}
      onChange={(value) => {
        const project = choices.find((item) => String(item.id) === value)
        onEdit({ kind: "project", project: project ? { id: project.id, name: project.name } : null })
      }}
    />
  )
}

export const PriorityField = ({ id, issue, onEdit }: Omit<PropertyFieldProps, "options">) => {
  const tPriority = useTranslations("issuePriority")
  return (
    <Select
      id={id}
      size="sm"
      variant="inline"
      options={ISSUE_PRIORITIES.map((priority) => ({
        value: priority,
        label: (
          <span className="flex items-center gap-2">
            <PriorityBar priority={priority} size="sm" decorative />
            {tPriority(`values.${priority}`)}
          </span>
        ),
      }))}
      value={issue.priority}
      onChange={(value) => {
        const priority = ISSUE_PRIORITIES.find((item) => item === value)
        if (priority) {
          onEdit({ kind: "priority", priority })
        }
      }}
    />
  )
}

type PersonFieldProps = {
  id: string
  people: PersonRef[]
  value: PersonRef | null
  onChange: (person: PersonRef | null) => void
  /** The first option, for nobody, e.g. "Unassigned". */
  noneLabel: string
  /** Shown above the field, e.g. in a form; in a properties list the property's label names it instead. */
  label?: ReactNode
  /** `inline` (the default) in a properties list; `default` in a form. */
  variant?: FieldVariant
}

/** Picks a person, or nobody, shown with their avatar: an issue's assignee, a checklist item's owner. */
export const PersonField = ({ id, people, value, onChange, noneLabel, label, variant = "inline" }: PersonFieldProps) => (
  <Select
    id={id}
    size="sm"
    variant={variant}
    label={label}
    options={[
      { value: UNASSIGNED, label: <span className="text-zinc-500 dark:text-zinc-400">{noneLabel}</span> },
      ...people.map((person) => ({
        value: String(person.id),
        label: (
          <span className="flex items-center gap-1.5">
            <Avatar name={person.name} decorative />
            {person.name}
          </span>
        ),
      })),
    ]}
    value={value ? String(value.id) : UNASSIGNED}
    onChange={(next) => onChange(people.find((person) => String(person.id) === next) ?? null)}
  />
)

export const AssigneeField = ({ id, issue, options, onEdit }: PropertyFieldProps) => {
  const t = useTranslations("issueDetail.properties")
  return (
    <PersonField
      id={id}
      people={options.people}
      value={issue.assignee}
      onChange={(assignee) => onEdit({ kind: "assignee", assignee })}
      noneLabel={t("unassigned")}
    />
  )
}

export const DueField = ({ id, issue, onEdit }: Omit<PropertyFieldProps, "options">) => (
  <Input
    id={id}
    type="date"
    size="sm"
    variant="inline"
    value={issue.due ?? ""}
    onChange={(event) => onEdit({ kind: "due", due: event.target.value || null })}
  />
)

export const LabelsField = ({ id, issue, options, onEdit }: PropertyFieldProps) => {
  const t = useTranslations("issueDetail.properties")
  return (
    <MultiSelectSearchable
      id={id}
      options={options.labels.map((label) => ({ value: label, label }))}
      values={issue.labels}
      onChange={(labels) => onEdit({ kind: "labels", labels })}
      placeholder={t("addLabel")}
      creatable
    />
  )
}

/** MOCK: UI only until the API has followers; the pick is gone on a reload, and nobody is notified or shared with. */
export const FollowersPropertyField = ({ id, issue }: Pick<PropertyFieldProps, "id" | "issue">) => {
  const people = useOrganizationPeople()
  const [followers, setFollowers] = useState<FollowersValue>({ personIds: [], departmentIds: [] })
  return <FollowersAvatars id={id} people={people} department={issue.department} value={followers} onChange={setFollowers} />
}

// A single select's "nothing picked" choice.
const NO_OPTION = "none"

type CustomFieldProps = {
  id: string
  field: IssueFieldValue
  onEdit: (edit: IssueEdit) => void
}

/** A custom field's text, saved when the field loses focus or on Enter, so typing doesn't log every keystroke. */
const TextField = ({ id, field, onEdit }: CustomFieldProps) => {
  const t = useTranslations("issueDetail.properties")
  const [text, setText] = useState(field.value ?? "")
  // Follows the field when its value changes from elsewhere (e.g. a source's review).
  const [shownValue, setShownValue] = useState(field.value)
  if (field.value !== shownValue) {
    setShownValue(field.value)
    setText(field.value ?? "")
  }

  const save = () => onEdit({ kind: "field", fieldId: field.id, value: text.trim() || null })

  return (
    <Input
      id={id}
      size="sm"
      variant="inline"
      value={text}
      placeholder={t("empty")}
      error={field.required && !text.trim()}
      onChange={(event) => setText(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur()
        }
      }}
    />
  )
}

/** An issue's custom field, with the control its kind needs. An archived one only shows its value. */
export const CustomField = ({ id, field, onEdit }: CustomFieldProps) => {
  const t = useTranslations("issueDetail.properties")
  const { definition } = field
  if (!definition || definition.kind === "text") {
    return definition?.archived ? <span>{field.value}</span> : <TextField id={id} field={field} onEdit={onEdit} />
  }
  if (definition.archived) {
    return <span>{field.value}</span>
  }

  if (definition.kind === "date") {
    return (
      <Input
        id={id}
        type="date"
        size="sm"
        variant="inline"
        value={field.value ?? ""}
        error={field.required && !field.value}
        onChange={(event) => onEdit({ kind: "field", fieldId: field.id, value: event.target.value || null })}
      />
    )
  }

  // Archived options can't be picked, but stay on the issues that have them.
  const options = definition.options
    .filter((option) => !option.archived || definition.optionIds.includes(option.id))
    .map((option) => ({ value: String(option.id), label: option.name }))
  const namesOf = (optionIds: number[]) =>
    definition.options.filter((option) => optionIds.includes(option.id)).map((option) => option.name).join(", ") || null
  const pick = (optionIds: number[]) => onEdit({ kind: "field", fieldId: field.id, value: namesOf(optionIds), optionIds })

  if (definition.kind === "multiSelect") {
    return (
      <MultiSelectSearchable
        id={id}
        options={options}
        values={definition.optionIds.map(String)}
        error={field.required && definition.optionIds.length === 0}
        onChange={(values) => pick(values.map(Number))}
      />
    )
  }

  return (
    <Select
      id={id}
      size="sm"
      variant="inline"
      options={[...(field.required ? [] : [{ value: NO_OPTION, label: <span className="text-zinc-500 dark:text-zinc-400">{t("empty")}</span> }]), ...options]}
      value={definition.optionIds[0] === undefined ? (field.required ? undefined : NO_OPTION) : String(definition.optionIds[0])}
      placeholder={t("empty")}
      error={field.required && definition.optionIds.length === 0}
      onChange={(next) => pick(next === NO_OPTION ? [] : [Number(next)])}
    />
  )
}
