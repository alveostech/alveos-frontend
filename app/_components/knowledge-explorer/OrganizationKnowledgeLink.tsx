"use client"

import Link from "next/link"
import { ArrowRight, Globe } from "lucide-react"
import { useTranslations } from "next-intl"
import { ORGANIZATION_SPACE_PARAM } from "@/app/_lib/knowledge/spaces"

/**
 * To the organization's space in the knowledge base: the explorer's
 * `treeFooter` where it browses one department's or project's space only.
 */
export const OrganizationKnowledgeLink = () => {
  const t = useTranslations("knowledgeExplorer.organizationLink")

  return (
    <Link
      href={`/dashboard/knowledge-base?space=${ORGANIZATION_SPACE_PARAM}`}
      className="group flex items-center gap-2.5 rounded-lg border border-black/8 px-3 py-2.5 text-sm hover:bg-black/[.03] dark:border-white/[.145] dark:hover:bg-white/[.04]"
    >
      <Globe className="size-4 shrink-0 text-zinc-500" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{t("title")}</span>
        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{t("hint")}</span>
      </span>
      <ArrowRight
        className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400 transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  )
}
