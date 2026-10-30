import { BookOpen } from "lucide-react"
import { useTranslations } from "next-intl"
import type { LinkedArticle } from "@/app/_lib/issues/types"

// Projects link knowledge articles instead of having a KB space of their own.
// A block of the About card, above Access.
export const KnowledgeSection = ({ articles }: { articles: LinkedArticle[] }) => {
  const t = useTranslations("project.knowledge")
  return (
    <div className="flex flex-col gap-3 border-t border-black/8 pt-4 dark:border-white/[.145]">
      <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{t("title")}</h3>
      {articles.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {articles.map((article) => (
            <li key={article.id} className="flex items-center gap-2.5 text-sm">
              <BookOpen aria-hidden className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{article.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
