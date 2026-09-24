"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import type { KnowledgeSpace } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

const FORM_ID = "knowledge-document-form"

type DocumentModalProps = {
  open: boolean
  /** The space the new item will be created in. */
  space: KnowledgeSpace
  onClose: () => void
  onAdd: (file: File) => void
}

export const DocumentModal = ({ open, space, onClose, onAdd }: DocumentModalProps) => {
  const t = useTranslations("knowledgeExplorer")
  const [file, setFile] = useState<File | null>(null)
  const [showError, setShowError] = useState(false)
  // A file input can't be cleared through state: remount it on each opening.
  const [inputKey, setInputKey] = useState(0)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setFile(null)
      setShowError(false)
      setInputKey((current) => current + 1)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!file?.size) {
      setShowError(true)
      return
    }
    onAdd(file)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("documentModal.title")}
      description={<SpaceVisibility space={space} />}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Plus}>
            {t("documentModal.submit")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit}>
        <Input
          key={inputKey}
          id="knowledge-document-file"
          type="file"
          label={t("documentModal.fileLabel")}
          required
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          error={showError && !file?.size && t("errors.emptyDocument")}
          className="h-auto py-2 file:mr-3 file:rounded file:bg-black/5 file:px-2 file:py-1 file:text-sm dark:file:bg-white/10"
        />
      </form>
    </Modal>
  )
}
