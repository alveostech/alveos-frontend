"use client"

import { useState, type FormEvent } from "react"
import { Trash2 } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { NUMERIC_DATE } from "@/i18n/config"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import { addDays, isoDay, parseDay } from "@/app/_lib/issues/query"
import { useTicketing } from "./use-ticketing"

type DelegationModalProps = {
  open: boolean
  onClose: () => void
  me: string
  now: number
}

const FORM_ID = "delegation-form"

/** Hands the signed-in user's approvals to a colleague for a period — holidays, absences. */
export const DelegationModal = ({ open, onClose, me, now }: DelegationModalProps) => {
  const t = useTranslations("ticket.delegation")
  const format = useFormatter()
  const { delegations, team } = useTicketing(now)
  const colleagues = team.filter((name) => name !== me)
  const [to, setTo] = useState("")
  const [start, setStart] = useState(isoDay(now))
  const [end, setEnd] = useState(isoDay(addDays(now, 7)))
  const [showErrors, setShowErrors] = useState(false)

  const mine = delegations.filter((delegation) => delegation.from === me && delegation.end >= now)
  const invalid = !to || !start || !end || parseDay(end) < parseDay(start)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (invalid) {
      setShowErrors(true)
      return
    }
    // The last day counts in full.
    issuesStore.addDelegation(me, to, parseDay(start), addDays(parseDay(end), 1) - 1)
    setShowErrors(false)
    setTo("")
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="submit" form={FORM_ID}>
            {t("save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <form id={FORM_ID} noValidate onSubmit={submit} className="flex flex-col gap-4">
          <Select
            id="delegation-to"
            label={t("to")}
            required
            value={to}
            onChange={setTo}
            options={colleagues.map((name) => ({ value: name, label: name }))}
            error={showErrors && !to ? t("toRequired") : undefined}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="delegation-start"
              type="date"
              label={t("from")}
              required
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
            <Input
              id="delegation-end"
              type="date"
              label={t("until")}
              required
              value={end}
              onChange={(event) => setEnd(event.target.value)}
              error={showErrors && !!start && !!end && parseDay(end) < parseDay(start) ? t("endBeforeStart") : undefined}
            />
          </div>
        </form>

        {mine.length > 0 && (
          <ul aria-label={t("current")} className="flex flex-col gap-1 border-t border-black/8 pt-4 dark:border-white/[.145]">
            {mine.map((delegation) => (
              <li key={delegation.id} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  {t("entry", {
                    name: delegation.to,
                    from: format.dateTime(delegation.start, NUMERIC_DATE),
                    until: format.dateTime(delegation.end, NUMERIC_DATE),
                  })}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={Trash2}
                  aria-label={t("remove", { name: delegation.to })}
                  title={t("remove", { name: delegation.to })}
                  onClick={() => issuesStore.removeDelegation(delegation.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
