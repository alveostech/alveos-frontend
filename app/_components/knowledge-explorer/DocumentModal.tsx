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
  /** Called with the chosen files, all accepted by the API once checked, and whether to draft an article from each. */
  onAdd: (documents: CheckedDocument[], generateDraft: boolean) => void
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
  // the chosen files once checked (a recording's duration takes a moment to read); empty while none is
  const [checked, setChecked] = useState<{ file: File, result: CheckedDocument | { refusal: DocumentRefusal } }[]>([])
  const [checking, setChecking] = useState(false)
  // on by default, as when files are dropped: unchecked, they're only stored
  const [generateDraft, setGenerateDraft] = useState(true)
  const [showError, setShowError] = useState(false)
  // A file input can't be cleared through state: remount it on each opening.
  const [inputKey, setInputKey] = useState(0)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setChecked([])
      setGenerateDraft(true)
      setShowError(false)
      setInputKey((current) => current + 1)
    }
  }

  const handleFiles = async(files: File[]) => {
    setChecked([])
    if (files.length === 0) {
      return
    }
    setChecking(true)
    const results = await Promise.all(files.map(async(file) => ({ file, result: await checkDocument(file) })))
    setChecking(false)
    setChecked(results)
  }

  const accepted = checked.flatMap(({ result }) => "refusal" in result ? [] : [result])
  const refused = checked.flatMap(({ file, result }) => "refusal" in result ? [{ name: file.name, refusal: result.refusal }] : [])
  // one file: its reason under the field; several: each refused one listed below it
  const error = checked.length === 0
    ? t("errors.emptyDocument")
    : refused.length === 0
      ? null
      : checked.length === 1
        ? t(REFUSAL_ERRORS[refused[0].refusal])
        : true

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (checking) {
      return
    }
    if (error) {
      setShowError(true)
      return
    }
    onAdd(accepted, generateDraft)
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
          multiple
          label={t("documentModal.fileLabel")}
          required
          caption={t("documentModal.fileHint")}
          onChange={(event) => void handleFiles([...(event.target.files ?? [])])}
          error={showError && error}
          className="h-auto py-2 file:mr-3 file:rounded file:bg-black/5 file:px-2 file:py-1 file:text-sm dark:file:bg-white/10"
        />
        {showError && checked.length > 1 && refused.length > 0 && (
          <ul role="alert" className="mt-2 flex flex-col gap-1 text-sm text-red-600 dark:text-red-400">
            {refused.map(({ name, refusal }) => (
              <li key={name}>
                <span className="font-medium">{name}</span>: {t(REFUSAL_ERRORS[refusal])}
              </li>
            ))}
          </ul>
        )}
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
