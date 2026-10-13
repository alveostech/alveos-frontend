"use client"

import { useState } from "react"
import { Trash2 } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import { issuesStore, nextDropName } from "@/app/_lib/issues/issues-store"
import { addDays, endOfMonth, isoDay, startOfDay } from "@/app/_lib/issues/query"
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  type Issue,
  type IssueMeta,
  type IssuePriority,
  type IssueStatus,
} from "@/app/_lib/issues/types"

type IssueSidebarProps = {
  issue: Issue
  meta: IssueMeta
  me: string
  now: number
  onDelete: () => void
}

const NEW_DROP = "__new"
const NONE = "__none"

/** Parses an hours field: empty clears it, negatives become 0. */
const parseHours = (value: string, round: boolean) => {
  if (value.trim() === "") {
    return null
  }
  const hours = Math.max(0, Number(value))
  if (Number.isNaN(hours)) {
    return undefined
  }
  return round ? Math.round(hours) : hours
}

/** A number field that saves when it loses focus or on Enter — not on every keystroke. */
const HoursField = ({
  id,
  label,
  value,
  step,
  onCommit,
}: {
  id: string
  label: string
  value: number | null
  step: number
  onCommit: (raw: string) => void
}) => {
  const [draft, setDraft] = useState(value === null ? "" : String(value))
  const [shown, setShown] = useState(value)
  // Follow changes made elsewhere (undo, another field) while not typing.
  if (value !== shown) {
    setShown(value)
    setDraft(value === null ? "" : String(value))
  }
  return (
    <Input
      id={id}
      type="number"
      min={0}
      step={step}
      inputMode="decimal"
      size="sm"
      label={label}
      placeholder="—"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => onCommit(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur()
        }
      }}
    />
  )
}

/** The issue's properties: status, drop, priority, hours, dates, people, labels. */
export const IssueSidebar = ({ issue, meta, me, now, onDelete }: IssueSidebarProps) => {
  const t = useTranslations("issueDetail.fields")
  const tStatus = useTranslations("issueFields.status")
  const tPriority = useTranslations("issueFields.priority")
  const format = useFormatter()
  const [newLabel, setNewLabel] = useState("")
  const update = issuesStore.update

  const setDue = (due: string | null) => {
    if (due !== issue.due) {
      update(issue.id, { due }, me, { type: "due", date: due })
    }
  }

  const today = startOfDay(now)

  // One patch with the final value, then one timeline entry per person or label.
  const setAssignees = (next: string[]) => {
    const added = next.filter((name) => !issue.assignees.includes(name))
    const removed = issue.assignees.filter((name) => !next.includes(name))
    // Assigning yourself means you take it on: no need to accept it.
    const accepted = [
      ...new Set([...issue.accepted.filter((name) => !removed.includes(name)), ...(added.includes(me) ? [me] : [])]),
    ]
    update(issue.id, { assignees: next, accepted }, me)
    added.forEach((name) => update(issue.id, {}, me, { type: "assigned", name }))
    removed.forEach((name) => update(issue.id, {}, me, { type: "unassigned", name }))
  }

  const setLabels = (next: string[]) => {
    const added = next.filter((name) => !issue.labels.includes(name))
    const removed = issue.labels.filter((name) => !next.includes(name))
    update(issue.id, { labels: next }, me)
    added.forEach((name) => update(issue.id, {}, me, { type: "labelAdded", name }))
    removed.forEach((name) => update(issue.id, {}, me, { type: "labelRemoved", name }))
  }

  const addNewLabel = () => {
    const name = newLabel.trim()
    if (!name) {
      return
    }
    const canonical = issuesStore.ensureLabel(name)
    if (!issue.labels.some((label) => label.toLowerCase() === canonical.toLowerCase())) {
      update(issue.id, { labels: [...issue.labels, canonical] }, me, { type: "labelAdded", name: canonical })
    }
    setNewLabel("")
  }

  const people = [...new Set([...meta.team, ...issue.assignees])]
  const labelNames = [...new Set([...meta.labels.map((label) => label.name), ...issue.labels])]
  const drops = issue.drop && !meta.drops.list.includes(issue.drop) ? [...meta.drops.list, issue.drop] : meta.drops.list
  // With impact and urgency set, the priority is read off their matrix, not picked.
  const priorityFromMatrix = !!issue.ticket.impact && !!issue.ticket.urgency

  return (
    <div className="flex flex-col gap-4">
      <Select
        id={`issue-${issue.id}-status`}
        size="sm"
        label={t("status")}
        value={issue.status}
        options={ISSUE_STATUSES.map((status) => ({ value: status, label: tStatus(status) }))}
        onChange={(value) => {
          const status = value as IssueStatus
          if (status !== issue.status) {
            update(issue.id, { status }, me, { type: "status", to: status })
          }
        }}
      />

      <Select
        id={`issue-${issue.id}-drop`}
        size="sm"
        label={t("drop")}
        value={issue.drop ?? NONE}
        options={[
          { value: NONE, label: t("noDrop") },
          ...drops.map((drop) => ({ value: drop, label: drop })),
          { value: NEW_DROP, label: t("newDrop") },
        ]}
        onChange={(value) => {
          let drop = value === NONE ? null : value
          if (value === NEW_DROP) {
            drop = nextDropName(meta.drops.list)
            issuesStore.createDrop(drop, false)
          }
          if (drop !== issue.drop) {
            update(issue.id, { drop }, me, { type: "drop", name: drop })
          }
        }}
      />

      <Select
        id={`issue-${issue.id}-priority`}
        size="sm"
        label={t("priority")}
        caption={priorityFromMatrix ? t("priorityFromMatrix") : undefined}
        disabled={priorityFromMatrix}
        value={issue.priority ?? NONE}
        options={[
          { value: NONE, label: t("noPriority") },
          ...ISSUE_PRIORITIES.map((priority) => ({ value: priority, label: tPriority(priority) })),
        ]}
        onChange={(value) => {
          const priority = value === NONE ? null : (value as IssuePriority)
          if (priority !== issue.priority) {
            update(issue.id, { priority }, me, { type: "priority", to: priority })
          }
        }}
      />

      <div className="grid grid-cols-2 gap-3">
        <HoursField
          id={`issue-${issue.id}-effort`}
          label={t("effort")}
          value={issue.effort}
          step={1}
          onCommit={(raw) => {
            const hours = parseHours(raw, true)
            if (hours !== undefined && hours !== issue.effort) {
              update(issue.id, { effort: hours }, me, { type: "effort", hours })
            }
          }}
        />
        <HoursField
          id={`issue-${issue.id}-spent`}
          label={t("spent")}
          value={issue.spent}
          step={0.5}
          onCommit={(raw) => {
            const hours = parseHours(raw, false)
            if (hours !== undefined && hours !== issue.spent) {
              update(issue.id, { spent: hours }, me, { type: "spent", hours })
            }
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          id={`issue-${issue.id}-start`}
          type="date"
          size="sm"
          label={t("start")}
          value={issue.start ?? ""}
          onChange={(event) => {
            const start = event.target.value || null
            update(issue.id, { start }, me, { type: "start", date: start })
          }}
        />
        <Input
          id={`issue-${issue.id}-due`}
          type="date"
          size="sm"
          label={t("due")}
          value={issue.due ?? ""}
          onChange={(event) => setDue(event.target.value || null)}
        />
      </div>
      <div className="-mt-2 flex flex-wrap gap-1.5">
        <Button size="sm" variant="secondary" className="h-6! px-2! text-xs!" onClick={() => setDue(isoDay(today))}>
          {t("dueToday")}
        </Button>
        <Button size="sm" variant="secondary" className="h-6! px-2! text-xs!" onClick={() => setDue(isoDay(addDays(today, 7)))}>
          {t("dueInWeek")}
        </Button>
        <Button size="sm" variant="secondary" className="h-6! px-2! text-xs!" onClick={() => setDue(isoDay(endOfMonth(today)))}>
          {t("dueEndOfMonth")}
        </Button>
        {issue.due && (
          <Button size="sm" variant="ghost" className="h-6! px-2! text-xs!" onClick={() => setDue(null)}>
            {t("dueRemove")}
          </Button>
        )}
      </div>

      <MultiSelectSearchable
        id={`issue-${issue.id}-assignees`}
        label={t("assignees")}
        placeholder={t("assigneesPlaceholder")}
        options={people.map((name) => ({ value: name, label: name }))}
        values={issue.assignees}
        onChange={setAssignees}
      />

      <div className="flex flex-col gap-2">
        <MultiSelectSearchable
          id={`issue-${issue.id}-labels`}
          label={t("labels")}
          placeholder={t("labelsPlaceholder")}
          options={labelNames.map((name) => ({ value: name, label: name }))}
          values={issue.labels}
          onChange={setLabels}
        />
        <Input
          id={`issue-${issue.id}-new-label`}
          size="sm"
          maxLength={24}
          autoComplete="off"
          aria-label={t("newLabel")}
          placeholder={t("newLabelPlaceholder")}
          value={newLabel}
          onChange={(event) => setNewLabel(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              addNewLabel()
            }
          }}
        />
      </div>

      <div className="mt-2 flex flex-col items-start gap-2 border-t border-black/8 pt-3 text-xs text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
        <span>
          {t("createdOn", {
            date: format.dateTime(issue.createdAt, { dateStyle: "medium", timeStyle: "short" }),
            name: issue.createdBy,
          })}
        </span>
        <Button size="sm" variant="secondary" icon={Trash2} className="text-red-600! dark:text-red-400!" onClick={onDelete}>
          {t("delete")}
        </Button>
      </div>
    </div>
  )
}
