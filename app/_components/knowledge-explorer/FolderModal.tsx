"use client"

import { useState, type FormEvent } from "react"
import { Check, FolderPlus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import type { KnowledgeFolder, KnowledgeSpace } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

const FORM_ID = "knowledge-folder-form"

type FolderModalProps = {
  open: boolean
  /** The folder to rename, or `null` to create one. */
  folder: KnowledgeFolder | null
  space: KnowledgeSpace
  /** Names already used next to this folder — they can't be reused. */
  siblingNames: string[]
  /** The save is in flight. */
  saving?: boolean
  /** Why the last save failed: the API found the name taken, or anything else. */
  saveError?: "nameTaken" | "failed" | null
  onClose: () => void
  onSubmit: (name: string) => void
}

export const FolderModal = ({
  open,
  folder,
  space,
  siblingNames,
  saving = false,
  saveError = null,
  onClose,
  onSubmit,
}: FolderModalProps) => {
  const t = useTranslations("knowledgeExplorer")
  const [name, setName] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(folder?.name ?? "")
      setShowErrors(false)
    }
  }

  const trimmed = name.trim()
  const taken = siblingNames.some(
    (sibling) =>
      sibling.toLocaleLowerCase() === trimmed.toLocaleLowerCase() &&
      sibling !== folder?.name,
  )
  const error = !trimmed
    ? t("folderModal.nameRequired")
    : taken
      ? t("folderModal.nameTaken")
      : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (error) {
      setShowErrors(true)
      return
    }
    onSubmit(trimmed)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={folder ? t("folderModal.renameTitle") : t("folderModal.newTitle")}
      description={<SpaceVisibility space={space} />}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={folder ? Check : FolderPlus} loading={saving}>
            {folder ? t("folderModal.rename") : t("folderModal.create")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit}>
        <Input
          id="knowledge-folder-name"
          label={t("folderModal.nameLabel")}
          placeholder={t("folderModal.namePlaceholder")}
          required
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={
            (showErrors && error)
            // another session took the name since the tree was loaded
            || (saveError === "nameTaken" ? t("folderModal.nameTaken") : undefined)
          }
        />
        {saveError === "failed" && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {t("folderModal.saveError")}
          </p>
        )}
      </form>
    </Modal>
  )
}
