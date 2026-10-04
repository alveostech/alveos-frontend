"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import {
  DOCUMENT_ACCEPT,
  MAX_DOCUMENT_SIZE,
  documentMimeType,
} from "@/app/_lib/knowledge/knowledge-api"
import type { KnowledgeSpace } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

const FORM_ID = "knowledge-document-form"

type DocumentModalProps = {
  open: boolean
  /** The space the new item will be created in. */
  space: KnowledgeSpace
  /** The upload is in flight. */
  uploading?: boolean
  /** The last upload failed. */
  uploadError?: boolean
  onClose: () => void
  /** Called with a file the API accepts, and its type. */
  onAdd: (file: File, mimeType: NonNullable<ReturnType<typeof documentMimeType>>) => void
}

export const DocumentModal = ({
  open,
  space,
  uploading = false,
  uploadError = false,
  onClose,
  onAdd,
}: DocumentModalProps) => {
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

  const mimeType = file ? documentMimeType(file) : null
  const error = !file?.size
    ? t("errors.emptyDocument")
    : !mimeType
      ? t("errors.unsupportedDocument")
      : file.size > MAX_DOCUMENT_SIZE
        ? t("errors.documentTooLarge")
        : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (error || !file || !mimeType) {
      setShowError(true)
      return
    }
    onAdd(file, mimeType)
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
          <Button variant="secondary" onClick={onClose} disabled={uploading}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Plus} loading={uploading}>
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
          accept={DOCUMENT_ACCEPT}
          label={t("documentModal.fileLabel")}
          required
          caption={t("documentModal.fileHint")}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          error={showError && error}
          className="h-auto py-2 file:mr-3 file:rounded file:bg-black/5 file:px-2 file:py-1 file:text-sm dark:file:bg-white/10"
        />
        {uploadError && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {t("documentModal.uploadError")}
          </p>
        )}
      </form>
    </Modal>
  )
}
