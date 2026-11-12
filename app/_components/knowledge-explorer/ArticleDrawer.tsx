"use client"

import { useState, type FormEvent } from "react"
import { Check, Send, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { useDiscardGuard } from "@/app/_components/dialog/use-discard-guard"
import { Input } from "@/app/_components/input/Input"
import { MarkdownEditor } from "@/app/_components/markdown-editor/MarkdownEditor"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import type { ArticleItem, KnowledgeSpace, OpenedArticle } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

const FORM_ID = "knowledge-article-form"

type ArticleDrawerProps = {
  open: boolean
  /** The listed article to show or edit, or `null` to write a new one. */
  item: ArticleItem | null
  /** `item` with its content, once loaded. */
  article: OpenedArticle | null
  /** Loading `item`'s content failed. */
  loadError?: boolean
  /** The space the article lives in, or will be created in. */
  space: KnowledgeSpace
  /** Shows the article without editing controls. */
  readOnly?: boolean
  /** The save is in flight. */
  saving?: boolean
  /** The last save failed. */
  saveError?: boolean
  onClose: () => void
  /** isDraft: saved as a draft, or published (a published article stays published). */
  onSave: (values: { title: string, content: string, isDraft: boolean }) => void
  onDelete: (item: ArticleItem) => void
}

export const ArticleDrawer = ({
  open,
  item,
  article,
  loadError = false,
  space,
  readOnly = false,
  saving = false,
  saveError = false,
  onClose,
  onSave,
  onDelete,
}: ArticleDrawerProps) => {
  const t = useTranslations("knowledgeExplorer")
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  const loading = item !== null && article === null && !loadError
  // Typed since the drawer opened and not saved: closing asks first. Not while it's only shown, or still loading.
  const dirty = open && !readOnly && !loading && !loadError && (title !== (article?.title ?? item?.title ?? "") || content !== (article?.content ?? ""))
  const { requestClose, discardModal } = useDiscardGuard(dirty, onClose)

  // Reset the fields each time the drawer opens and once the article's
  // content arrives — the drawer stays mounted between openings.
  const formKey = open ? `${item?.id ?? "new"}:${article ? "loaded" : "pending"}` : null
  const [lastFormKey, setLastFormKey] = useState(formKey)
  if (formKey !== lastFormKey) {
    setLastFormKey(formKey)
    if (formKey !== null) {
      setTitle(article?.title ?? item?.title ?? "")
      setContent(article?.content ?? "")
      setShowErrors(false)
    }
  }

  const body = loading ? (
    <Skeleton count={4} />
  ) : loadError ? (
    <p role="alert" className="text-sm text-red-600 dark:text-red-400">
      {t("articleDrawer.loadError")}
    </p>
  ) : null

  if (readOnly && item) {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={item.title}
        description={<SpaceVisibility space={space} />}
        footer={
          <Button variant="secondary" onClick={onClose}>
            {t("close")}
          </Button>
        }
      >
        {body ?? <MarkdownPreview>{article?.content ?? ""}</MarkdownPreview>}
      </Drawer>
    )
  }

  const titleError = showErrors && !title.trim() && t("errors.titleRequired")
  const contentError =
    showErrors && !content.trim() && t("errors.contentRequired")

  // a new article or a draft can be saved as a draft or published; a published one is saved as is
  const isDraft = item === null || item.isDraft
  const save = (asDraft: boolean) => {
    if (!title.trim() || !content.trim()) {
      setShowErrors(true)
      return
    }
    onSave({ title: title.trim(), content, isDraft: asDraft })
  }

  // Enter in the title keeps the article as it is: a draft stays a draft
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    save(item?.isDraft ?? false)
  }

  return (
    <>
      <Drawer
        open={open}
        onClose={requestClose}
        title={item ? t("articleDrawer.editTitle") : t("articleDrawer.newTitle")}
        description={
          item?.isDraft ? (
            <span className="flex flex-wrap items-center gap-2">
              <Chip tone="warning">{t("draft.chip")}</Chip>
              {t("draft.hint")}
            </span>
          ) : (
            <SpaceVisibility space={space} />
          )
        }
        footer={
          <>
            {item && (
              <Button
                variant="danger"
                icon={Trash2}
                onClick={() => onDelete(item)}
                disabled={saving}
                className="mr-auto"
              >
                {t("actions.delete")}
              </Button>
            )}
            <Button variant="secondary" onClick={requestClose} disabled={saving}>
              {t("cancel")}
            </Button>
            {isDraft ? (
              <>
                <Button variant="secondary" onClick={() => save(true)} loading={saving} disabled={body !== null}>
                  {t("draft.save")}
                </Button>
                <Button icon={Send} onClick={() => save(false)} loading={saving} disabled={body !== null}>
                  {t("draft.publish")}
                </Button>
              </>
            ) : (
              <Button
                type="submit"
                form={FORM_ID}
                icon={Check}
                loading={saving}
                disabled={body !== null}
              >
                {t("articleDrawer.save")}
              </Button>
            )}
          </>
        }
      >
        {body ?? <form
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
            maxLength={255}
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
          {saveError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {t("articleDrawer.saveError")}
            </p>
          )}
        </form>}
      </Drawer>
      {discardModal}
    </>
  )
}
