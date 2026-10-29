"use client"

import { useState, type FormEvent } from "react"
import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"

const FORM_ID = "project-rename-form"

type ProjectRenameModalProps = {
  open: boolean
  onClose: () => void
  /** The project to rename. Kept by the parent through the exit animation. */
  project: { id: number, name: string } | null
  /** Gets the trimmed new name; the parent saves it and closes the modal. */
  onRename: (name: string) => void
}

/** Renames a project. UI-only for now — the API has no projects yet, so the parent keeps the new name locally. */
export const ProjectRenameModal = ({ open, onClose, project, onRename }: ProjectRenameModalProps) => {
  const t = useTranslations("projectRenameModal")
  const [name, setName] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(project?.name ?? "")
      setShowErrors(false)
    }
  }

  const trimmedName = name.trim()
  const nameError = trimmedName === "" ? t("nameRequired") : null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (nameError || project === null) {
      setShowErrors(true)
      return
    }
    onRename(trimmedName)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Check}>
            {t("rename")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          id="project-rename-name"
          label={t("name")}
          required
          maxLength={255}
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={showErrors && nameError}
        />
      </form>
    </Modal>
  )
}
