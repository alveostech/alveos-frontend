"use client"

import { AlertTriangle, Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import type { KnowledgeItem } from "@/app/_lib/knowledge/types"

type DraftStatusProps = {
  item: KnowledgeItem
}

/**
 * Where a document is with the article draft asked of it: a chip while it's
 * being written or when it failed (why, on hover), nothing otherwise — once
 * written, the draft is its own row next to the document.
 */
export const DraftStatus = ({ item }: DraftStatusProps) => {
  const t = useTranslations("knowledgeExplorer.draftStatus")

  if (item.type !== "DOCUMENT" || !item.draftStatus || item.draftStatus === "DONE") {
    return null
  }

  if (item.draftStatus === "PROCESSING") {
    return (
      <span title={t("processingHint")}>
        <Chip>
          <Sparkles className="size-3 animate-pulse" aria-hidden="true" />
          {t("processing")}
        </Chip>
      </span>
    )
  }

  return (
    <span title={t(`failures.${item.draftFailure ?? "FAILED"}`)}>
      <Chip tone="warning">
        <AlertTriangle className="size-3" aria-hidden="true" />
        {t("failed")}
      </Chip>
    </span>
  )
}
