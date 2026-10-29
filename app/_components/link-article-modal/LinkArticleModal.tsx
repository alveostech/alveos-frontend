"use client"

import { useState } from "react"
import { Link2, Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { LinkedArticleRow } from "@/app/_components/linked-article-row/LinkedArticleRow"
import type { LinkedArticle } from "@/app/_lib/issues/types"

type LinkArticleModalProps = {
  open: boolean
  onClose: () => void
  /** The articles that can still be linked: the ones already linked are left out by the parent. */
  articles: LinkedArticle[]
  onLink: (article: LinkedArticle) => void
}

/** Picks a knowledge article from any department to link, searching by title. */
export const LinkArticleModal = ({ open, onClose, articles, onLink }: LinkArticleModalProps) => {
  const t = useTranslations("linkArticleModal")
  const [query, setQuery] = useState("")

  // Clear the search on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setQuery("")
    }
  }

  const search = query.trim().toLowerCase()
  const matches = articles.filter((article) => article.title.toLowerCase().includes(search))

  return (
    <Modal open={open} onClose={onClose} title={t("title")} description={t("description")}>
      <div className="flex flex-col gap-2">
        <Input
          id="link-article-search"
          size="sm"
          aria-label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          autoComplete="off"
          prepend={<Search aria-hidden className="size-4" />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {matches.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {articles.length === 0 ? t("empty") : t("noMatch")}
          </p>
        ) : (
          <ul className="divide-y divide-black/8 dark:divide-white/[.145]">
            {matches.map((article) => (
              <li key={article.id}>
                <LinkedArticleRow
                  article={article}
                  action={
                    <Button variant="secondary" size="sm" icon={Link2} onClick={() => onLink(article)}>
                      {t("link")}
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
