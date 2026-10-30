"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Modal } from "@/app/_components/dialog/Modal"
import { Select } from "@/app/_components/input/Select"
import type { PersonRef } from "@/app/_lib/issues/types"
import client from "@/sdk/client"

type ShareIssueModalProps = {
  open: boolean
  onClose: () => void
  issueId: number
  /** Who has it now. */
  sharedWith: PersonRef[]
  /** Someone was added or removed. */
  onChange: () => void
}

/**
 * Who outside an issue's department can see it: they can read it and comment.
 * Adding or removing someone saves at once. Give it a new `key` per opening.
 */
export const ShareIssueModal = ({ open, onClose, issueId, sharedWith, onChange }: ShareIssueModalProps) => {
  const t = useTranslations("shareIssueModal")
  const tDialog = useTranslations("dialog")
  const [people, setPeople] = useState(sharedWith)
  const [candidates, setCandidates] = useState<PersonRef[]>([])
  const [failed, setFailed] = useState(false)
  const handler = { targetIssueId: issueId }

  // Who can still be added changes with each save.
  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false

    void client.issues
      .listIssueShareCandidates({ handler: { targetIssueId: issueId }, issueId })
      .then(({ status, data }) => {
        if (!cancelled) {
          setCandidates(status === 200 ? data.map(({ id, name }) => ({ id, name })) : [])
          setFailed(status !== 200)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [open, issueId, people])

  const apply = async(request: ReturnType<typeof client.issues.shareIssue>) => {
    setFailed(false)
    try {
      const { status, data } = await request
      if (status === 200) {
        setPeople(data.sharedWith.map(({ id, name }) => ({ id, name })))
        onChange()
        return
      }
    } catch {
      // handled below, like a refusal
    }
    setFailed(true)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title")}
      description={t("description")}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {tDialog("close")}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {failed && <Callout tone="warning">{t("error")}</Callout>}
        <Select
          id="share-issue-person"
          label={t("addPerson")}
          searchable
          placeholder={t("choosePerson")}
          options={candidates.map((person) => ({ value: String(person.id), label: person.name }))}
          onChange={(value) => void apply(client.issues.shareIssue({ handler, issueId, userId: Number(value) }))}
        />
        {people.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("nobody")}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {people.map((person) => (
              <li key={person.id} className="flex items-center gap-2 text-sm text-black dark:text-zinc-50">
                <Avatar name={person.name} decorative />
                <span className="min-w-0 flex-1 truncate">{person.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={X}
                  aria-label={t("remove", { name: person.name })}
                  title={t("remove", { name: person.name })}
                  onClick={() => void apply(client.issues.unshareIssue({ handler, issueId, userId: person.id }))}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
