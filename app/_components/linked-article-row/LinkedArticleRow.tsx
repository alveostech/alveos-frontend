import type { ReactNode } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { ITEM_ICONS } from "@/app/_components/knowledge-explorer/ExplorerTable"
import { knowledgeItemHref } from "@/app/_lib/knowledge/spaces"
import type { KnowledgeItem } from "@/app/_lib/knowledge/types"

type LinkedArticleRowProps = {
  item: KnowledgeItem
  /** The department whose space holds it; `null` for the organization's. */
  departmentName: string | null
  /** A control on the right, e.g. unlink or link. */
  action?: ReactNode
}

/** One knowledge item in a list (e.g. a project's linked knowledge): its title, which opens it, its type and space. */
export const LinkedArticleRow = ({ item, departmentName, action }: LinkedArticleRowProps) => {
  const t = useTranslations("linkedArticle")
  const tTypes = useTranslations("knowledgeExplorer.types")
  const Icon = ITEM_ICONS[item.type]
  const meta = [tTypes(item.type), departmentName ?? t("organization")].join(" · ")

  return (
    <div className="flex items-center gap-3 py-2.5">
      <Icon aria-hidden className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link href={knowledgeItemHref(item)} className="truncate text-sm font-medium text-black hover:underline dark:text-zinc-50">
          {item.title}
        </Link>
        <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{meta}</span>
      </div>
      {action}
    </div>
  )
}
