import Link from "next/link"
import { useTranslations } from "next-intl"
import { ITEM_ICONS } from "@/app/_components/knowledge-explorer/ExplorerTable"
import { useProjectKnowledge } from "@/app/_lib/knowledge/project-knowledge"
import { knowledgeItemHref } from "@/app/_lib/knowledge/spaces"

// Projects link knowledge items instead of having a KB space of their own: each member sees the
// ones of the spaces they read. A block of the About card, above Access.
export const KnowledgeSection = ({ projectId }: { projectId: number }) => {
  const t = useTranslations("project.knowledge")
  const { links, hiddenCount, loading } = useProjectKnowledge(projectId)
  return (
    <div className="flex flex-col gap-3 border-t border-black/8 pt-4 dark:border-white/[.145]">
      <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{t("title")}</h3>
      {links.length === 0 && !loading ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {links.map(({ item }) => {
            const Icon = ITEM_ICONS[item.type]
            return (
              <li key={item.id} className="flex items-center gap-2.5 text-sm">
                <Icon aria-hidden className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                <Link href={knowledgeItemHref(item)} className="min-w-0 flex-1 truncate text-black hover:underline dark:text-zinc-50">
                  {item.title}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {hiddenCount > 0 && <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("hidden", { count: hiddenCount })}</p>}
    </div>
  )
}
