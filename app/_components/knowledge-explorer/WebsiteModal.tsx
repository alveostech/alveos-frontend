"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import type { KnowledgeSpace } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

const FORM_ID = "knowledge-website-form"

/** The normalized URL, or `null` unless it's a valid http(s) URL. */
const parseWebsiteUrl = (value: string) => {
  try {
    const url = new URL(value.trim())
    return ["https:", "http:"].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

type WebsiteModalProps = {
  open: boolean
  /** The space the new item will be created in. */
  space: KnowledgeSpace
  /** The save is in flight. */
  saving?: boolean
  /** The last save failed. */
  saveError?: boolean
  onClose: () => void
  onAdd: (values: { title: string, url: string }) => void
}

export const WebsiteModal = ({
  open,
  space,
  saving = false,
  saveError = false,
  onClose,
  onAdd,
}: WebsiteModalProps) => {
  const t = useTranslations("knowledgeExplorer")
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTitle("")
      setUrl("")
      setShowErrors(false)
    }
  }

  const parsedUrl = parseWebsiteUrl(url)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || !parsedUrl) {
      setShowErrors(true)
      return
    }
    onAdd({ title: title.trim(), url: parsedUrl })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("websiteModal.title")}
      description={<SpaceVisibility space={space} />}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Plus} loading={saving}>
            {t("websiteModal.submit")}
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <Input
          id="knowledge-website-title"
          label={t("websiteModal.titleLabel")}
          placeholder={t("websiteModal.titlePlaceholder")}
          required
          maxLength={255}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={showErrors && !title.trim() && t("errors.titleRequired")}
        />
        <Input
          id="knowledge-website-url"
          type="url"
          label={t("websiteModal.urlLabel")}
          placeholder={t("websiteModal.urlPlaceholder")}
          required
          maxLength={2048}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          error={showErrors && !parsedUrl && t("errors.invalidUrl")}
        />
        {saveError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("websiteModal.saveError")}
          </p>
        )}
      </form>
    </Modal>
  )
}
