"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { CalendarDays, Clock, Lock, Plus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { LabelChip, PRIORITY_DOT_CLASSES } from "@/app/_components/issue-card/IssueFields"
import { useTicketing } from "@/app/_components/ticket-workflow/use-ticketing"
import { issuesStore, nextDropName } from "@/app/_lib/issues/issues-store"
import { citingIssues } from "@/app/_lib/issues/mentions"
import { addDays, endOfMonth, isoDay, parseDay, startOfDay } from "@/app/_lib/issues/query"
import { approvalRuleFor } from "@/app/_lib/issues/ticket-engine"
import {
  ISSUE_PRIORITIES,
  TICKET_LEVELS,
  TICKET_TYPES,
  type Issue,
  type IssueMeta,
  type IssuePriority,
  type TicketFieldName,
  type TicketLevel,
  type TicketType,
} from "@/app/_lib/issues/types"
import { LogTimeModal } from "./LogTimeModal"
import { BOX, DASHED_BUTTON, DIVIDER, LABEL_TEXT, MUTED_TEXT, OUTLINE_BUTTON, TITLE_TEXT } from "./styles"

type DetailsPanelProps = {
  issue: Issue
  issues: Issue[]
  meta: IssueMeta
  me: string
  now: number
  onOpenIssue: (id: number) => void
}

const NONE = "__none"
const NEW_DROP = "__new"
const DAY_MS = 24 * 60 * 60 * 1000

/** Label on the left, the value — which edits in place — on the right. */
const Row = ({ label, htmlFor, children }: { label: string, htmlFor?: string, children: ReactNode }) => {
  const labelClass = `pt-1.5 text-[13px] leading-5 ${LABEL_TEXT}`
  return (
    <div className="grid grid-cols-[100px_minmax(0,1fr)] items-start gap-x-1">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {label}
        </label>
      ) : (
        <span className={labelClass}>{label}</span>
      )}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/** A quiet line under a value. */
const Hint = ({ children, id }: { children: ReactNode, id?: string }) => (
  <p id={id} className={`px-2 pt-0.5 text-xs ${MUTED_TEXT}`}>
    {children}
  </p>
)

/** Plain text in the value column, aligned with the editable values around it. */
const StaticValue = ({ children }: { children: ReactNode }) => (
  <div className={`flex min-h-8 items-center gap-2 px-2 text-sm ${TITLE_TEXT}`}>{children}</div>
)

/** Marks a field whose change voids the approvals given. */
const RestartDot = () => <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-[#facc15]" />

/** A trigger that reads as a value and opens its editor below. */
const ValueButton = ({ expanded, onClick, children }: { expanded: boolean, onClick: () => void, children: ReactNode }) => (
  <Button
    variant="ghost"
    size="sm"
    aria-expanded={expanded}
    onClick={onClick}
    className="w-full justify-start! px-2! font-normal! hover:bg-black/[.03]! dark:hover:bg-[#18181c]! [&>span]:min-w-0 [&>span]:justify-start"
  >
    {children}
  </Button>
)

/** A number of hours typed in place, saved on blur or Enter, dropped on Escape. */
const EstimateField = ({ id, label, value, onCommit, onDone }: { id: string, label: string, value: number | null, onCommit: (hours: number | null) => void, onDone: () => void }) => {
  const [draft, setDraft] = useState(value === null ? "" : String(value))
  const commit = () => {
    const hours = draft.trim() === "" ? null : Math.max(0, Math.round(Number(draft) * 4) / 4)
    if (hours === null || !Number.isNaN(hours)) {
      onCommit(hours)
    }
    onDone()
  }
  return (
    <Input
      id={id}
      variant="inline"
      size="sm"
      type="number"
      inputMode="decimal"
      min={0}
      step={0.5}
      autoFocus
      aria-label={label}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur()
        }
        if (event.key === "Escape") {
          event.stopPropagation()
          onDone()
        }
      }}
      className="w-24 font-mono"
    />
  )
}

/** An amount shown formatted, edited as a plain number. */
const AmountField = ({ id, value, onCommit }: { id: string, value: number | null, onCommit: (amount: number | null) => void }) => {
  const format = useFormatter()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const shown = value === null ? "" : format.number(value, { style: "currency", currency: "EUR" })
  return (
    <Input
      id={id}
      variant="inline"
      size="sm"
      inputMode="decimal"
      placeholder="—"
      value={editing ? draft : shown}
      onFocus={() => {
        setDraft(value === null ? "" : String(value))
        setEditing(true)
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        setEditing(false)
        const amount = draft.trim() === "" ? null : Math.max(0, Number(draft.replace(",", ".")))
        if (amount === null || !Number.isNaN(amount)) {
          if (amount !== value) {
            onCommit(amount)
          }
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur()
        }
        if (event.key === "Escape") {
          event.stopPropagation()
          setDraft(value === null ? "" : String(value))
          requestAnimationFrame(() => (event.target as HTMLInputElement).blur())
        }
      }}
      className="font-mono"
    />
  )
}

/**
 * The ticket's properties: who and when (details), what kind of request it is
 * (classification). Values read as text and edit in place; what is computed —
 * the priority, the hours spent — is never typed in.
 */
export const DetailsPanel = ({ issue, issues, meta, me, now, onOpenIssue }: DetailsPanelProps) => {
  const t = useTranslations("issueDetail.details")
  const tType = useTranslations("ticket.type")
  const tLevel = useTranslations("ticket.level")
  const tPriority = useTranslations("issueFields.priority")
  const format = useFormatter()
  const { config } = useTicketing(now)
  const [editing, setEditing] = useState<"assignees" | "dates" | "estimate" | "labels" | null>(null)
  const [loggingTime, setLoggingTime] = useState(false)
  const [newLabel, setNewLabel] = useState("")
  const [transferTo, setTransferTo] = useState<string | null>(null)
  const [transferNote, setTransferNote] = useState("")
  const [noteMissing, setNoteMissing] = useState(false)

  const { ticket } = issue
  const update = issuesStore.update
  const updateTicket = (patch: Parameters<typeof issuesStore.updateTicket>[1]) => issuesStore.updateTicket(issue.id, patch, me)
  const id = (name: string) => `issue-${issue.id}-${name}`
  const toggle = (what: NonNullable<typeof editing>) => setEditing((current) => (current === what ? null : what))
  const optional = (value: string) => (value === NONE ? null : value)
  const early = ticket.stage === "new" || ticket.stage === "triage"

  // While approvers decide, changing these voids what they approved.
  const rule = ticket.stage === "approval" && ticket.approval?.status === "pending" ? approvalRuleFor(config, issue) : null
  const restarts = (field: TicketFieldName) => !!rule?.invalidatingFields.includes(field)
  const withDot = (field: TicketFieldName, value: ReactNode) =>
    restarts(field) ? (
      <span className="inline-flex items-center gap-2">
        {value}
        <RestartDot />
      </span>
    ) : (
      value
    )

  /* ---------- people ---------- */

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

  const changeGroup = (group: string) => {
    if (group === ticket.group) {
      return
    }
    // The first group is routing; moving between groups has to say why.
    if (!ticket.group) {
      issuesStore.transferGroup(issue.id, group, "", me)
      return
    }
    setTransferNote("")
    setNoteMissing(false)
    setTransferTo(group)
  }

  const submitTransfer = (event: FormEvent) => {
    event.preventDefault()
    if (transferTo && issuesStore.transferGroup(issue.id, transferTo, transferNote, me).ok) {
      setTransferTo(null)
    } else {
      setNoteMissing(true)
    }
  }

  /* ---------- dates ---------- */

  const setDue = (due: string | null) => {
    if (due !== issue.due) {
      update(issue.id, { due }, me, { type: "due", date: due })
    }
  }
  const setStart = (start: string | null) => {
    if (start !== issue.start) {
      update(issue.id, { start }, me, { type: "start", date: start })
    }
  }
  const today = startOfDay(now)
  const shortDate = (day: string) => format.dateTime(parseDay(day), { day: "numeric", month: "short" })
  const dueDays = issue.due === null ? null : Math.round((parseDay(issue.due) - today) / DAY_MS)

  /* ---------- labels ---------- */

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
  const levelOptions = [{ value: NONE, label: t("notSet") }, ...TICKET_LEVELS.map((level) => ({ value: level, label: tLevel(level) }))]
  const priorityFromMatrix = !!ticket.impact && !!ticket.urgency
  const cited = citingIssues(issue, issues)
  const hours = (value: number) => t("hoursValue", { hours: value })

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby={id("details")} className={`${BOX} flex flex-col gap-1 p-4`}>
        <h2 id={id("details")} className={`mb-2 text-sm font-medium ${TITLE_TEXT}`}>
          {t("title")}
        </h2>

        <Row label={t("requester")}>
          <StaticValue>
            <Avatar name={ticket.requester} size="base" ring="none" />
            <span className="truncate">{ticket.requester}</span>
          </StaticValue>
        </Row>

        <Row label={t("assigned")}>
          <div className="flex min-h-8 flex-wrap items-center gap-1 px-2">
            {issue.assignees.map((name) => (
              <Avatar key={name} name={name} size="base" ring="none" />
            ))}
            <Button
              variant="secondary"
              size="sm"
              square
              icon={Plus}
              aria-label={t("addAssignee")}
              title={t("addAssignee")}
              aria-expanded={editing === "assignees"}
              className={`size-6! rounded-full! [&_svg]:size-3.5 ${DASHED_BUTTON}`}
              onClick={() => toggle("assignees")}
            />
          </div>
          {editing === "assignees" && (
            <div className="flex flex-col gap-1.5 px-2 pt-1.5">
              <MultiSelectSearchable
                id={id("assignees")}
                label={<span className="sr-only">{t("assigned")}</span>}
                placeholder={t("assigneesPlaceholder")}
                options={people.map((name) => ({ value: name, label: name }))}
                values={issue.assignees}
                onChange={setAssignees}
              />
              <Button size="sm" variant="ghost" className="h-7! self-end" onClick={() => setEditing(null)}>
                {t("done")}
              </Button>
            </div>
          )}
        </Row>

        <Row label={t("group")} htmlFor={id("group")}>
          <Select
            id={id("group")}
            variant="inline"
            size="sm"
            placeholder={t("notSet")}
            value={ticket.group ?? undefined}
            options={config.groups.map((group) => ({ value: group.name, label: group.name }))}
            onChange={changeGroup}
          />
        </Row>

        <Row label={t("dueDate")}>
          <ValueButton expanded={editing === "dates"} onClick={() => toggle("dates")}>
            <CalendarDays size={15} aria-hidden="true" className="shrink-0 text-zinc-400 dark:text-[#8b8b95]" />
            <span className={`truncate ${issue.due ? TITLE_TEXT : MUTED_TEXT}`}>
              {issue.due ? format.dateTime(parseDay(issue.due), { dateStyle: "medium" }) : t("noDueDate")}
            </span>
            {issue.start && <span className={`truncate ${MUTED_TEXT}`}>{t("from", { date: shortDate(issue.start) })}</span>}
          </ValueButton>
          {dueDays !== null && issue.state === "open" && (
            <Hint>{dueDays >= 0 ? t("dueIn", { days: dueDays }) : t("overdue", { days: -dueDays })}</Hint>
          )}
          {editing === "dates" && (
            <div className="flex flex-col gap-2 px-2 pt-2">
              <div className="grid grid-cols-2 gap-2">
                <Input id={id("start")} type="date" size="sm" label={t("start")} value={issue.start ?? ""} onChange={(event) => setStart(event.target.value || null)} />
                <Input id={id("due")} type="date" size="sm" label={t("due")} value={issue.due ?? ""} onChange={(event) => setDue(event.target.value || null)} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" className={`h-6! px-2! text-xs! ${OUTLINE_BUTTON}`} onClick={() => setDue(isoDay(today))}>
                  {t("dueToday")}
                </Button>
                <Button size="sm" variant="secondary" className={`h-6! px-2! text-xs! ${OUTLINE_BUTTON}`} onClick={() => setDue(isoDay(addDays(today, 7)))}>
                  {t("dueInWeek")}
                </Button>
                <Button size="sm" variant="secondary" className={`h-6! px-2! text-xs! ${OUTLINE_BUTTON}`} onClick={() => setDue(isoDay(endOfMonth(today)))}>
                  {t("dueEndOfMonth")}
                </Button>
                {issue.due && (
                  <Button size="sm" variant="ghost" className="h-6! px-2! text-xs!" onClick={() => setDue(null)}>
                    {t("dueRemove")}
                  </Button>
                )}
              </div>
            </div>
          )}
        </Row>

        <Row label={t("time")}>
          <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1 px-2 text-sm">
            <span className={`font-mono ${TITLE_TEXT}`}>{hours(issue.spent ?? 0)}</span>
            {editing === "estimate" ? (
              <EstimateField
                id={id("estimate")}
                label={t("estimate")}
                value={issue.effort}
                onCommit={(effort) => {
                  if (effort !== issue.effort) {
                    update(issue.id, { effort }, me, { type: "effort", hours: effort })
                  }
                }}
                onDone={() => setEditing(null)}
              />
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className={`h-6! px-1! text-[13px]! font-normal! ${MUTED_TEXT} hover:text-black! dark:hover:text-zinc-100!`}
                onClick={() => setEditing("estimate")}
              >
                {issue.effort === null ? t("setEstimate") : t("ofEstimate", { hours: issue.effort })}
              </Button>
            )}
            <Button size="sm" variant="secondary" icon={Clock} className={`ml-auto h-7! ${OUTLINE_BUTTON}`} onClick={() => setLoggingTime(true)}>
              {t("logTime")}
            </Button>
          </div>
        </Row>

        <Row label={t("drop")} htmlFor={id("drop")}>
          <Select
            id={id("drop")}
            variant="inline"
            size="sm"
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
        </Row>

        <div className={`my-3 border-t ${DIVIDER}`} />
        <h3 className={`mb-2 text-xs font-medium ${LABEL_TEXT}`}>{t("classification")}</h3>

        <Row label={t("type")} htmlFor={early ? id("type") : undefined}>
          {early ? (
            <Select
              id={id("type")}
              variant="inline"
              size="sm"
              value={ticket.type}
              options={TICKET_TYPES.map((type) => ({ value: type, label: tType(type) }))}
              onChange={(value) => updateTicket({ type: value as TicketType })}
            />
          ) : (
            <StaticValue>
              <span className="truncate">{tType(ticket.type)}</span>
              <Lock size={13} aria-hidden="true" className="shrink-0 text-zinc-400 dark:text-[#6b6b74]" />
              <span className="sr-only">{t("typeLocked")}</span>
            </StaticValue>
          )}
        </Row>

        <Row label={t("category")} htmlFor={id("category")}>
          <Select
            id={id("category")}
            variant="inline"
            size="sm"
            value={ticket.category ?? NONE}
            options={[
              { value: NONE, label: t("notSet") },
              ...config.categories.map((item) => ({ value: item, label: withDot("category", item) })),
            ]}
            onChange={(value) => updateTicket({ category: optional(value) })}
          />
        </Row>

        <Row label={t("amount")} htmlFor={id("amount")}>
          <div className="flex items-center gap-2">
            <AmountField id={id("amount")} value={ticket.amount} onCommit={(amount) => updateTicket({ amount })} />
            {restarts("amount") && <RestartDot />}
          </div>
        </Row>
        {rule && rule.invalidatingFields.length > 0 && (
          <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-1">
            <span />
            <Hint>{t("restartsApprovals")}</Hint>
          </div>
        )}

        <Row label={t("department")} htmlFor={id("department")}>
          <Select
            id={id("department")}
            variant="inline"
            size="sm"
            value={ticket.department ?? NONE}
            options={[
              { value: NONE, label: t("notSet") },
              ...config.departments.map((item) => ({ value: item, label: withDot("department", item) })),
            ]}
            onChange={(value) => updateTicket({ department: optional(value) })}
          />
        </Row>

        <Row label={t("impact")} htmlFor={id("impact")}>
          <Select
            id={id("impact")}
            variant="inline"
            size="sm"
            value={ticket.impact ?? NONE}
            options={levelOptions.map((option) => ({ ...option, label: option.value === NONE ? option.label : withDot("impact", option.label) }))}
            onChange={(value) => updateTicket({ impact: optional(value) as TicketLevel | null })}
          />
        </Row>

        <Row label={t("urgency")} htmlFor={id("urgency")}>
          <Select
            id={id("urgency")}
            variant="inline"
            size="sm"
            value={ticket.urgency ?? NONE}
            options={levelOptions.map((option) => ({ ...option, label: option.value === NONE ? option.label : withDot("urgency", option.label) }))}
            onChange={(value) => updateTicket({ urgency: optional(value) as TicketLevel | null })}
          />
        </Row>

        <Row label={t("priority")} htmlFor={priorityFromMatrix ? undefined : id("priority")}>
          {priorityFromMatrix ? (
            <>
              <StaticValue>
                {issue.priority && <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${PRIORITY_DOT_CLASSES[issue.priority]}`} />}
                {issue.priority ? tPriority(issue.priority) : t("notSet")}
              </StaticValue>
              <Hint>{t("priorityFromMatrix")}</Hint>
            </>
          ) : (
            <Select
              id={id("priority")}
              variant="inline"
              size="sm"
              value={issue.priority ?? NONE}
              options={[
                { value: NONE, label: t("notSet") },
                ...ISSUE_PRIORITIES.map((priority) => ({
                  value: priority,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${PRIORITY_DOT_CLASSES[priority]}`} />
                      {tPriority(priority)}
                    </span>
                  ),
                })),
              ]}
              onChange={(value) => {
                const priority = value === NONE ? null : (value as IssuePriority)
                if (priority !== issue.priority) {
                  update(issue.id, { priority }, me, { type: "priority", to: priority })
                }
              }}
            />
          )}
        </Row>

        <Row label={t("labels")}>
          <div className="flex min-h-8 flex-wrap items-center gap-1.5 px-2">
            {issue.labels.map((name) => (
              <LabelChip key={name} name={name} labels={meta.labels} />
            ))}
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              aria-expanded={editing === "labels"}
              className={`h-[22px]! rounded-full! px-2! text-[11px]! font-normal! [&_svg]:size-3 ${DASHED_BUTTON}`}
              onClick={() => toggle("labels")}
            >
              {t("addLabel")}
            </Button>
          </div>
          {editing === "labels" && (
            <div className="flex flex-col gap-1.5 px-2 pt-1.5">
              <MultiSelectSearchable
                id={id("labels")}
                label={<span className="sr-only">{t("labels")}</span>}
                placeholder={t("labelsPlaceholder")}
                options={labelNames.map((name) => ({ value: name, label: name }))}
                values={issue.labels}
                onChange={setLabels}
              />
              <Input
                id={id("new-label")}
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
              <Button size="sm" variant="ghost" className="h-7! self-end" onClick={() => setEditing(null)}>
                {t("done")}
              </Button>
            </div>
          )}
        </Row>

        {ticket.resolution && (
          <Row label={t("resolution")}>
            <div className="px-2 pt-1.5 text-sm">
              <p className={TITLE_TEXT}>{ticket.resolution.category}</p>
              {ticket.resolution.note && <p className={`mt-0.5 ${LABEL_TEXT}`}>{ticket.resolution.note}</p>}
            </div>
          </Row>
        )}

        {(ticket.linked.length > 0 || cited.length > 0) && (
          <Row label={t("related")}>
            <div className="flex flex-wrap gap-1.5 px-2 pt-1">
              {[...new Set([...ticket.linked, ...cited.map((other) => other.id)])].map((other) => (
                <Button key={other} size="sm" variant="secondary" className={`h-6! px-2! font-mono text-xs! ${OUTLINE_BUTTON}`} onClick={() => onOpenIssue(other)}>
                  #{other}
                </Button>
              ))}
            </div>
          </Row>
        )}
      </section>

      <LogTimeModal open={loggingTime} onClose={() => setLoggingTime(false)} issueId={issue.id} me={me} />

      <Modal
        open={transferTo !== null}
        onClose={() => setTransferTo(null)}
        size="sm"
        title={t("transferTitle", { group: transferTo ?? "" })}
        description={t("transferDescription")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTransferTo(null)}>
              {t("cancel")}
            </Button>
            <Button type="submit" form={id("transfer")}>
              {t("transferConfirm")}
            </Button>
          </>
        }
      >
        <form id={id("transfer")} noValidate onSubmit={submitTransfer}>
          <Textarea
            id={id("transfer-note")}
            label={t("transferNote")}
            required
            rows={3}
            maxLength={500}
            value={transferNote}
            onChange={(event) => setTransferNote(event.target.value)}
            error={noteMissing ? t("transferNoteRequired") : undefined}
          />
        </form>
      </Modal>
    </div>
  )
}
