"use client"

import { useState } from "react"
import { Link2, Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { LinkedArticleRow } from "@/app/_components/linked-article-row/LinkedArticleRow"
import type { KnowledgeItem } from "@/app/_lib/knowledge/types"
import { useKnowledgeSearch } from "@/app/_lib/knowledge/use-knowledge-search"

type LinkArticleModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /** Already linked: left out of the results. */
  linkedIds: Set<number>
  /** Names of the departments whose spaces the user reads, to say where each item lives. */
  departmentNames: Map<number, string>
  onLink: (item: KnowledgeItem) => void
}

/**
 * Picks a knowledge item to link from any space the user reads, with the
 * knowledge base's search (by meaning and by words). Drafts never show.
 */
export const LinkArticleModal = ({ open, onClose, organizationId, linkedIds, departmentNames, onLink }: LinkArticleModalProps) => {
  const t = useTranslations("linkArticleModal")
  const [query, setQuery] = useState("")
  const search = useKnowledgeSearch({ organizationId, query: open ? query.trim() : "", page: 1, sorter: undefined })

  // Clear the search on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setQuery("")
    }
  }

  const matches = query.trim() ? search.results.filter(({ item }) => !linkedIds.has(item.id)) : []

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
            {!query.trim() ? t("hint") : search.loading ? t("searching") : t("noMatch")}
          </p>
        ) : (
          <ul className="divide-y divide-black/8 dark:divide-white/[.145]">
            {matches.map(({ item }) => (
              <li key={item.id}>
                <LinkedArticleRow
                  item={item}
                  departmentName={item.departmentId === null ? null : departmentNames.get(item.departmentId) ?? null}
                  action={
                    <Button variant="secondary" size="sm" icon={Link2} onClick={() => onLink(item)}>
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
