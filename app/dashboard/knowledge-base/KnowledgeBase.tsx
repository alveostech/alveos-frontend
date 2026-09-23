"use client"

import { FormEvent, useRef, useState } from "react"
import {
  ArrowUpRight,
  FileText,
  Globe,
  NotebookPen,
  Plus,
  Search,
  X,
} from "lucide-react"
import { useFormatter, useTranslations, type Messages } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"

// Labels live in `knowledgeBase.categories.<type>` — one full string per
// category, since articles and noun genders differ across locales.
const categories = [
  { type: "document", icon: FileText },
  { type: "article", icon: NotebookPen },
  { type: "website", icon: Globe },
] as const

type KnowledgeType = (typeof categories)[number]["type"]
type KnowledgeError = keyof Messages["knowledgeBase"]["errors"]
type KnowledgeItem = {
  id: string
  type: KnowledgeType
  title: string
  content: string
}

export function KnowledgeBase() {
  const t = useTranslations("knowledgeBase")
  const format = useFormatter()
  const [items, setItems] = useState<KnowledgeItem[]>([])
  const [queries, setQueries] = useState<Record<KnowledgeType, string>>({
    document: "",
    article: "",
    website: "",
  })
  const [type, setType] = useState<KnowledgeType>("document")
  const [selected, setSelected] = useState<KnowledgeItem | null>(null)
  const [error, setError] = useState<KnowledgeError | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)

  function openEditor(nextType: KnowledgeType = "document") {
    setType(nextType)
    setSelected(null)
    setError(null)
    form.current?.reset()
    dialog.current?.showModal()
  }

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const file = data.get("file") as File | null
    let title = String(data.get("title") ?? "").trim()
    let content = String(data.get("content") ?? "").trim()
    if (type === "document") {
      if (!file?.size) {
        setError("emptyDocument")
        return
      }
      title = file.name
      content = t("dialog.documentSummary", {
        size: format.number(file.size / 1024, { maximumFractionDigits: 1 }),
      })
    } else if (!title || !content) {
      setError("missingFields")
      return
    }
    if (type === "website") {
      try {
        const url = new URL(content)
        if (!["https:", "http:"].includes(url.protocol)) {
          throw new Error("Invalid protocol")
        }
        content = url.href
      } catch {
        setError("invalidUrl")
        return
      }
    }
    setItems((current) => [
      ...current,
      { id: crypto.randomUUID(), type, title, content },
    ])
    setQueries((current) => ({ ...current, [type]: "" }))
    setAnnouncement(t("announcement", { title }))
    dialog.current?.close()
  }

  return (
    <DashboardPage
      title={t("title")}
      headerActions={
        <Button size="sm" icon={Plus} onClick={() => openEditor()}>
          {t("newKnowledge")}
        </Button>
      }
    >
      <div className="mx-auto max-w-6xl space-y-6 text-black dark:text-zinc-50">
        <div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t("intro")}
          </p>
          <p className="mt-1 text-xs text-zinc-500">{t("previewNotice")}</p>
        </div>
        {categories.map(({ type: category, icon: Icon }) => {
          const categoryItems = items.filter((item) => item.type === category)
          const query = queries[category].trim().toLocaleLowerCase()
          const filtered = categoryItems.filter((item) =>
            `${item.title} ${item.content}`.toLocaleLowerCase().includes(query),
          )
          return (
            <section
              key={category}
              aria-labelledby={`${category}-heading`}
              className="overflow-hidden rounded-xl border border-black/8 bg-white dark:border-white/[.145] dark:bg-black"
            >
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                      <Icon size={18} aria-hidden="true" />
                    </div>
                    <div>
                      <h2
                        id={`${category}-heading`}
                        className="text-sm font-semibold"
                      >
                        {t(`categories.${category}.title`)}
                      </h2>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {t(`categories.${category}.description`)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-zinc-500">
                      {t(`categories.${category}.all`)}{" "}
                      <span className="ml-1 tabular-nums text-black dark:text-zinc-50">
                        ({categoryItems.length})
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Plus}
                      onClick={() => openEditor(category)}
                    >
                      {t(`categories.${category}.singular`)}
                    </Button>
                  </div>
                </div>
                <div className="mt-5 max-w-2xl">
                  <Input
                    aria-label={t(`categories.${category}.searchLabel`)}
                    type="search"
                    placeholder={t(`categories.${category}.searchPlaceholder`)}
                    prepend={<Search size={16} aria-hidden="true" />}
                    value={queries[category]}
                    onChange={(event) =>
                      setQueries((current) => ({
                        ...current,
                        [category]: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div className="min-h-28 border-t border-black/8 dark:border-white/[.08]">
                {filtered.length ? (
                  <ul className="divide-y divide-black/5 dark:divide-white/[.08]">
                    {filtered.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(item)
                            dialog.current?.showModal()
                          }}
                          className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:hover:bg-zinc-900 sm:px-6"
                        >
                          <Icon
                            size={16}
                            className="shrink-0 text-zinc-400"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {item.title}
                          </span>
                          <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-900">
                            {t("draft")}
                          </span>
                          <ArrowUpRight
                            size={15}
                            className="text-zinc-400"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="px-6 py-7 text-center">
                    <p className="text-sm text-zinc-500">
                      {query
                        ? t(`categories.${category}.noMatch`)
                        : t(`categories.${category}.empty`)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {query
                        ? t("noMatchHint")
                        : t(`categories.${category}.emptyHint`)}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )
        })}
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="knowledge-dialog-title"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-black/8 bg-white p-6 text-black shadow-xl backdrop:bg-black/50 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2
            id="knowledge-dialog-title"
            className="min-w-0 break-words text-base font-semibold"
          >
            {selected ? selected.title : t("newKnowledge")}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            square
            icon={X}
            aria-label={t("dialog.close")}
            onClick={() => dialog.current?.close()}
          />
        </div>
        {selected ? (
          <div className="space-y-4">
            <p className="text-xs text-zinc-500">
              {t("dialog.temporaryDraft", { type: selected.type })}
            </p>
            {selected.type === "website" ? (
              <a
                href={selected.content}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-sm underline underline-offset-4"
              >
                {selected.content}
              </a>
            ) : (
              <p className="whitespace-pre-wrap break-words text-sm leading-6">
                {selected.content}
              </p>
            )}
          </div>
        ) : (
          <form ref={form} onSubmit={addItem} className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-medium">
                {t("dialog.typeLegend")}
              </legend>
              <div className="flex flex-wrap gap-3">
                {categories.map((category) => (
                  <label
                    key={category.type}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <input
                      type="radio"
                      name="type"
                      value={category.type}
                      checked={type === category.type}
                      onChange={() => {
                        setType(category.type)
                        setError(null)
                      }}
                      className="accent-black dark:accent-white"
                    />
                    {t(`categories.${category.type}.singular`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div key={type} className="space-y-4">
              {type === "document" ? (
                <Input
                  id="knowledge-file"
                  name="file"
                  label={t("dialog.documentLabel")}
                  type="file"
                  required
                  className="h-auto py-2 file:mr-3 file:rounded file:bg-zinc-100 file:px-2 file:py-1 file:text-black"
                />
              ) : (
                <>
                  <Input
                    id="knowledge-title"
                    name="title"
                    label={t("dialog.titleLabel")}
                    placeholder={
                      type === "article"
                        ? t("dialog.articleTitlePlaceholder")
                        : t("dialog.websiteTitlePlaceholder")
                    }
                    required
                    maxLength={200}
                  />
                  {type === "article" ? (
                    <Textarea
                      id="knowledge-content"
                      name="content"
                      label={t("dialog.articleContentLabel")}
                      placeholder={t("dialog.articleContentPlaceholder")}
                      required
                      rows={6}
                    />
                  ) : (
                    <Input
                      id="knowledge-url"
                      name="content"
                      label={t("dialog.websiteUrlLabel")}
                      type="url"
                      placeholder={t("dialog.websiteUrlPlaceholder")}
                      required
                    />
                  )}
                </>
              )}
            </div>
            <p className="text-xs leading-5 text-zinc-500">
              {t("dialog.draftNotice")}
            </p>
            {error && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-400"
              >
                {t(`errors.${error}`)}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-black/8 pt-4 dark:border-white/[.145]">
              <Button
                variant="secondary"
                onClick={() => dialog.current?.close()}
              >
                {t("dialog.cancel")}
              </Button>
              <Button type="submit" icon={Plus}>
                {t("dialog.addDraft")}
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </DashboardPage>
  )
}
