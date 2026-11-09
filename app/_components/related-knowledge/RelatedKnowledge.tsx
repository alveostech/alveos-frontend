"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { ITEM_ICONS } from "@/app/_components/knowledge-explorer/ExplorerTable"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { knowledgeApi } from "@/app/_lib/knowledge/knowledge-api"
import { knowledgeArticleHref } from "@/app/_lib/knowledge/spaces"
import type { KnowledgeItem } from "@/app/_lib/knowledge/types"
import type { KnowledgeSearchResult } from "@/app/_lib/knowledge/use-knowledge-search"

const TITLE_CLASSES = "truncate text-left text-sm font-medium text-black hover:underline dark:text-zinc-50"

type RelatedKnowledgeProps = {
  results: KnowledgeSearchResult[]
  loading: boolean
  error: boolean
}

/**
 * Knowledge items found by meaning for something (e.g. an issue): each with
 * its best matching passage. Articles open in the knowledge base, documents
 * download, websites open in a new tab.
 */
export const RelatedKnowledge = ({ results, loading, error }: RelatedKnowledgeProps) => {
  const t = useTranslations("relatedKnowledge")
  const [downloadError, setDownloadError] = useState(false)

  if (loading && results.length === 0) {
    return <Skeleton count={2} />
  }
  if (error) {
    return <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("loadError")}</p>
  }
  if (results.length === 0) {
    return <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
  }

  const download = (item: KnowledgeItem) => {
    setDownloadError(false)
    // the URL answers with `Content-Disposition: attachment`: the page stays
    void knowledgeApi
      .documentDownloadUrl(item.organizationId, item, item.id)
      .then((url) => window.location.assign(url))
      .catch(() => setDownloadError(true))
  }

  const title = (item: KnowledgeItem) => {
    switch (item.type) {
      case "ARTICLE":
        return <Link href={knowledgeArticleHref(item)} className={TITLE_CLASSES}>{item.title}</Link>
      case "DOCUMENT":
        return <button type="button" onClick={() => download(item)} className={TITLE_CLASSES}>{item.title}</button>
      case "WEBSITE":
        return (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className={`flex min-w-0 items-center gap-1 ${TITLE_CLASSES}`}>
            <span className="truncate">{item.title}</span>
            <ArrowUpRight className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
          </a>
        )
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {results.map(({ item, snippets }) => {
          const Icon = ITEM_ICONS[item.type]
          const snippet = snippets[0]
          return (
            <li key={item.id} className="flex min-w-0 gap-2.5">
              <Icon className="mt-0.5 size-4 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <div className="flex min-w-0 flex-col gap-0.5">
                {title(item)}
                {snippet && (
                  <p className="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                    {snippet.headingPath && (
                      <span className="font-medium text-zinc-600 dark:text-zinc-300">{snippet.headingPath} · </span>
                    )}
                    {snippet.text}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {downloadError && <p className="text-xs text-red-700 dark:text-red-400">{t("downloadError")}</p>}
    </div>
  )
}
