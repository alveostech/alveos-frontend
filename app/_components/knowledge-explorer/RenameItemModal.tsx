"use client"

import { useState, type FormEvent } from "react"
import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import type { KnowledgeItem } from "@/app/_lib/knowledge/types"

const FORM_ID = "knowledge-rename-item-form"

type RenameItemModalProps = {
  open: boolean
  /** The item to rename, e.g. a document whose file name says little. */
  item: KnowledgeItem | null
  saving?: boolean
  saveError?: boolean
  onClose: () => void
  onSave: (title: string) => void
}

/** Renames an item of the knowledge base: its title in listings, search and the AI's passages. */
export const RenameItemModal = ({ open, item, saving = false, saveError = false, onClose, onSave }: RenameItemModalProps) => {
  const t = useTranslations("knowledgeExplorer")
  const [title, setTitle] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTitle(item?.title ?? "")
      setShowErrors(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim()) {
      setShowErrors(true)
      return
    }
    onSave(title.trim())
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("renameModal.title")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Check} loading={saving}>
            {t("renameModal.save")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="knowledge-rename-item-title"
          label={t("renameModal.titleLabel")}
          required
          maxLength={255}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={showErrors && !title.trim() && t("errors.titleRequired")}
        />
        {saveError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("renameModal.saveError")}
          </p>
        )}
      </form>
    </Modal>
  )
}
