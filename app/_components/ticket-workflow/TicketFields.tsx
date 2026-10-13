"use client"

import { useState, type FormEvent } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import { TICKET_LEVELS, TICKET_TYPES, type Issue, type TicketLevel, type TicketType } from "@/app/_lib/issues/types"
import { useTicketing } from "./use-ticketing"

type TicketFieldsProps = {
  issue: Issue
  me: string
  now: number
  onOpenIssue: (id: number) => void
}

const NONE = "__none"

/**
 * The help-desk side of a ticket: who asked, what kind of request it is, which
 * group holds it, and the impact × urgency the priority is read from.
 */
export const TicketFields = ({ issue, me, now, onOpenIssue }: TicketFieldsProps) => {
  const t = useTranslations("ticket.fields")
  const tType = useTranslations("ticket.type")
  const tLevel = useTranslations("ticket.level")
  const format = useFormatter()
  const { config } = useTicketing(now)
  const { ticket } = issue
  const [amount, setAmount] = useState(ticket.amount === null ? "" : String(ticket.amount))
  const [shownAmount, setShownAmount] = useState(ticket.amount)
  const [transferTo, setTransferTo] = useState<string | null>(null)
  const [transferNote, setTransferNote] = useState("")
  const [noteMissing, setNoteMissing] = useState(false)

  // Follow changes made elsewhere while not typing.
  if (ticket.amount !== shownAmount) {
    setShownAmount(ticket.amount)
    setAmount(ticket.amount === null ? "" : String(ticket.amount))
  }

  const update = issuesStore.updateTicket
  const early = ticket.stage === "new" || ticket.stage === "triage"
  const id = (name: string) => `issue-${issue.id}-ticket-${name}`
  const optional = (value: string) => (value === NONE ? null : value)
  const transferFormId = id("transfer")

  const commitAmount = () => {
    const value = amount.trim() === "" ? null : Math.max(0, Number(amount))
    if (value !== null && Number.isNaN(value)) {
      setAmount(ticket.amount === null ? "" : String(ticket.amount))
      return
    }
    update(issue.id, { amount: value }, me)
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
    if (!transferTo) {
      return
    }
    if (issuesStore.transferGroup(issue.id, transferTo, transferNote, me).ok) {
      setTransferTo(null)
    } else {
      setNoteMissing(true)
    }
  }

  const levelOptions = [
    { value: NONE, label: t("notSet") },
    ...TICKET_LEVELS.map((level) => ({ value: level, label: tLevel(level) })),
  ]
  const workflow = t("workflowValue", { type: tType(ticket.type), version: ticket.workflowVersion })

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-xs font-semibold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">{t("title")}</h3>

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
        <dt className="text-zinc-600 dark:text-zinc-400">{t("requester")}</dt>
        <dd className="truncate font-medium">{ticket.requester}</dd>
        <dt className="text-zinc-600 dark:text-zinc-400">{t("workflow")}</dt>
        <dd className="truncate">{workflow}</dd>
        <dt className="text-zinc-600 dark:text-zinc-400">{t("transfers")}</dt>
        <dd className="tabular-nums">{ticket.transfers}</dd>
      </dl>

      <Select
        id={id("type")}
        size="sm"
        label={t("type")}
        caption={early ? undefined : t("typeLocked")}
        disabled={!early}
        value={ticket.type}
        options={TICKET_TYPES.map((type) => ({ value: type, label: tType(type) }))}
        onChange={(value) => update(issue.id, { type: value as TicketType }, me)}
      />

      <Select
        id={id("category")}
        size="sm"
        label={t("category")}
        value={ticket.category ?? NONE}
        options={[{ value: NONE, label: t("notSet") }, ...config.categories.map((item) => ({ value: item, label: item }))]}
        onChange={(value) => update(issue.id, { category: optional(value) }, me)}
      />

      <Select
        id={id("department")}
        size="sm"
        label={t("department")}
        value={ticket.department ?? NONE}
        options={[{ value: NONE, label: t("notSet") }, ...config.departments.map((item) => ({ value: item, label: item }))]}
        onChange={(value) => update(issue.id, { department: optional(value) }, me)}
      />

      <Select
        id={id("group")}
        size="sm"
        label={t("group")}
        placeholder={t("notSet")}
        value={ticket.group ?? undefined}
        options={config.groups.map((group) => ({ value: group.name, label: group.name }))}
        onChange={changeGroup}
      />

      <div className="grid grid-cols-2 gap-3">
        <Select
          id={id("impact")}
          size="sm"
          label={t("impact")}
          value={ticket.impact ?? NONE}
          options={levelOptions}
          onChange={(value) => update(issue.id, { impact: optional(value) as TicketLevel | null }, me)}
        />
        <Select
          id={id("urgency")}
          size="sm"
          label={t("urgency")}
          value={ticket.urgency ?? NONE}
          options={levelOptions}
          onChange={(value) => update(issue.id, { urgency: optional(value) as TicketLevel | null }, me)}
        />
      </div>

      <Input
        id={id("amount")}
        type="number"
        min={0}
        step={1}
        inputMode="decimal"
        size="sm"
        label={t("amount")}
        caption={ticket.amount === null ? undefined : format.number(ticket.amount, { style: "currency", currency: "EUR" })}
        placeholder="—"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        onBlur={commitAmount}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur()
          }
        }}
      />

      {ticket.resolution && (
        <div className="flex flex-col gap-0.5 text-sm">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{t("resolution")}</span>
          <span className="font-medium">{ticket.resolution.category}</span>
          {ticket.resolution.note && <span className="text-zinc-700 dark:text-zinc-300">{ticket.resolution.note}</span>}
        </div>
      )}

      {ticket.linked.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{t("linked")}</span>
          <div className="flex flex-wrap gap-1.5">
            {ticket.linked.map((linked) => (
              <Button key={linked} size="sm" variant="secondary" className="h-7!" onClick={() => onOpenIssue(linked)}>
                #{linked}
              </Button>
            ))}
          </div>
        </div>
      )}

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
            <Button type="submit" form={transferFormId}>
              {t("transferConfirm")}
            </Button>
          </>
        }
      >
        <form id={transferFormId} noValidate onSubmit={submitTransfer}>
          <Textarea
            id={`${transferFormId}-note`}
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
