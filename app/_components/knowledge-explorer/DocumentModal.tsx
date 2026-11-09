"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import {
  DOCUMENT_ACCEPT,
  checkDocument,
  type CheckedDocument,
  type DocumentRefusal,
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
  /** Called with a file the API accepts, checked, and whether to draft an article from it. */
  onAdd: (document: CheckedDocument, generateDraft: boolean) => void
}

const REFUSAL_ERRORS = {
  empty: "errors.emptyDocument",
  unsupported: "errors.unsupportedDocument",
  tooLarge: "errors.documentTooLarge",
  tooLong: "errors.recordingTooLong",
  unreadable: "errors.recordingUnreadable",
} as const satisfies Record<DocumentRefusal, string>

export const DocumentModal = ({
  open,
  space,
  uploading = false,
  uploadError = false,
  onClose,
  onAdd,
}: DocumentModalProps) => {
  const t = useTranslations("knowledgeExplorer")
  // the chosen file once checked (a recording's duration takes a moment to read); null while none is
  const [checked, setChecked] = useState<CheckedDocument | { refusal: DocumentRefusal } | null>(null)
  const [checking, setChecking] = useState(false)
  const [generateDraft, setGenerateDraft] = useState(false)
  const [showError, setShowError] = useState(false)
  // A file input can't be cleared through state: remount it on each opening.
  const [inputKey, setInputKey] = useState(0)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setChecked(null)
      setGenerateDraft(false)
      setShowError(false)
      setInputKey((current) => current + 1)
    }
  }

  const handleFile = async(file: File | null) => {
    setChecked(null)
    if (!file) {
      return
    }
    setChecking(true)
    const result = await checkDocument(file)
    setChecking(false)
    setChecked(result)
  }

  const error = !checked
    ? t("errors.emptyDocument")
    : "refusal" in checked
      ? t(REFUSAL_ERRORS[checked.refusal])
      : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (checking) {
      return
    }
    if (!checked || "refusal" in checked) {
      setShowError(true)
      return
    }
    onAdd(checked, generateDraft)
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
          <Button type="submit" form={FORM_ID} icon={Plus} loading={uploading || checking}>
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
          onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
          error={showError && error}
          className="h-auto py-2 file:mr-3 file:rounded file:bg-black/5 file:px-2 file:py-1 file:text-sm dark:file:bg-white/10"
        />
        <div className="mt-4">
          <Checkbox
            id="knowledge-document-generate-draft"
            label={t("documentModal.generateDraft")}
            caption={t("documentModal.generateDraftHint")}
            checked={generateDraft}
            onChange={(event) => setGenerateDraft(event.target.checked)}
          />
        </div>
        {uploadError && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {t("documentModal.uploadError")}
          </p>
        )}
      </form>
    </Modal>
  )
}
