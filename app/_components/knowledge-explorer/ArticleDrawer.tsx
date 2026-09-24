"use client"

import { useState, type FormEvent } from "react"
import { Check, Plus, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { Input } from "@/app/_components/input/Input"
import { MarkdownEditor } from "@/app/_components/markdown-editor/MarkdownEditor"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import type { ArticleItem, KnowledgeSpace } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

const FORM_ID = "knowledge-article-form"

type ArticleDrawerProps = {
  open: boolean
  /** The article to show or edit, or `null` to write a new one. */
  article: ArticleItem | null
  /** The space the article lives in, or will be created in. */
  space: KnowledgeSpace
  /** Shows the article without editing controls. */
  readOnly?: boolean
  onClose: () => void
  onSave: (values: { title: string, content: string }) => void
  onDelete: (article: ArticleItem) => void
}

export const ArticleDrawer = ({
  open,
  article,
  space,
  readOnly = false,
  onClose,
  onSave,
  onDelete,
}: ArticleDrawerProps) => {
  const t = useTranslations("knowledgeExplorer")
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  // Reset the fields each time the drawer opens, from the article being
  // edited — the drawer stays mounted between openings.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTitle(article?.title ?? "")
      setContent(article?.content ?? "")
      setShowErrors(false)
    }
  }

  if (readOnly && article) {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={article.title}
        description={<SpaceVisibility space={space} />}
        footer={
          <Button variant="secondary" onClick={onClose}>
            {t("close")}
          </Button>
        }
      >
        <MarkdownPreview>{article.content}</MarkdownPreview>
      </Drawer>
    )
  }

  const titleError = showErrors && !title.trim() && t("errors.titleRequired")
  const contentError =
    showErrors && !content.trim() && t("errors.contentRequired")

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || !content.trim()) {
      setShowErrors(true)
      return
    }
    onSave({ title: title.trim(), content })
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={article ? t("articleDrawer.editTitle") : t("articleDrawer.newTitle")}
      description={<SpaceVisibility space={space} />}
      footer={
        <>
          {article && (
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => onDelete(article)}
              className="mr-auto"
            >
              {t("actions.delete")}
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={article ? Check : Plus}>
            {article ? t("articleDrawer.save") : t("articleDrawer.create")}
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-5"
      >
        <Input
          id="knowledge-article-title"
          size="lg"
          label={t("articleDrawer.titleLabel")}
          placeholder={t("articleDrawer.titlePlaceholder")}
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={titleError}
        />
        <MarkdownEditor
          id="knowledge-article-content"
          label={t("articleDrawer.contentLabel")}
          placeholder={t("articleDrawer.contentPlaceholder")}
          required
          value={content}
          onChange={setContent}
          error={contentError}
          className="min-h-[50dvh]"
        />
      </form>
    </Drawer>
  )
}
