"use client"

import { useState } from "react"
import { ShieldCheck } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Select } from "@/app/_components/input/Select"

type Candidate = { id: number, name: string, email: string }

type AddOrgAdminModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /** Active people who aren't org admins yet. */
  candidates: Candidate[]
  /** Called with the new org admin's name once the role has changed. */
  onAdded: (name: string) => void
}

/** Picks a person and makes them an org admin. */
export const AddOrgAdminModal = ({ open, onClose, organizationId, candidates, onAdded }: AddOrgAdminModalProps) => {
  const t = useTranslations("organization.roles.addOrgAdmin")
  const tDialog = useTranslations("dialog")
  const [userId, setUserId] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  // Start blank on each opening: the modal stays mounted between them.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setUserId("")
      setError(false)
    }
  }

  const picked = candidates.find((candidate) => String(candidate.id) === userId)

  const confirm = async () => {
    if (!picked) {
      return
    }
    setSaving(true)
    setError(false)
    try {
      const { status } = await client.organizations.updateOrganizationUser({
        handler: { targetOrganizationId: organizationId },
        userId: picked.id,
        role: "ADMIN",
      })
      if (status !== 200) {
        setError(true)
        return
      }
      onAdded(picked.name)
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {tDialog("cancel")}
          </Button>
          <Button icon={ShieldCheck} onClick={confirm} loading={saving} disabled={!picked}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        {candidates.length > 0 ? (
          <Select
            id="add-org-admin-person"
            label={t("person")}
            placeholder={t("placeholder")}
            searchable
            value={userId}
            onChange={setUserId}
            options={candidates.map((candidate) => ({
              value: String(candidate.id),
              label: candidate.name,
              subtitle: candidate.email,
            }))}
          />
        ) : (
          <p className="text-zinc-600 dark:text-zinc-400">{t("noCandidates")}</p>
        )}
        {error && <p className="text-red-600 dark:text-red-400">{t("error")}</p>}
      </div>
    </Modal>
  )
}
