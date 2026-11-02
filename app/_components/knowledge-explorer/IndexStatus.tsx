"use client"

import { AlertTriangle, Loader2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { isIndexable, type KnowledgeItem } from "@/app/_lib/knowledge/types"

type IndexStatusProps = {
  item: KnowledgeItem
}

/**
 * Where an article or document is with search indexing: a chip while it's
 * being indexed or when it failed (the reason on hover), nothing once indexed
 * — the normal state needs no badge. Websites aren't indexed: nothing either.
 */
export const IndexStatus = ({ item }: IndexStatusProps) => {
  const t = useTranslations("knowledgeExplorer.indexStatus")

  if (!isIndexable(item) || item.indexStatus === "INDEXED") {
    return null
  }

  if (item.indexStatus === "PENDING") {
    return (
      <span title={t("pendingHint")}>
        <Chip>
          <Loader2 className="size-3 animate-spin" aria-hidden="true" />
          {t("pending")}
        </Chip>
      </span>
    )
  }

  return (
    // the reason comes from the API, as written there
    <span title={item.indexError ?? t("failedHint")}>
      <Chip tone="warning">
        <AlertTriangle className="size-3" aria-hidden="true" />
        {t("failed")}
      </Chip>
    </span>
  )
}
