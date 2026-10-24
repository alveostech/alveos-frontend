import { BookOpen, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import type { LinkedArticle } from "@/app/_lib/issues/types"

const STATUS_CLASSES: Record<LinkedArticle["status"], string> = {
  published: "text-zinc-500 dark:text-zinc-400",
  draft: "text-amber-700 dark:text-amber-400",
}

// Projects link knowledge articles instead of having a KB space of their own.
// "Link article" doesn't open anything yet.
export const KnowledgeSection = ({ articles }: { articles: LinkedArticle[] }) => {
  const t = useTranslations("project.knowledge")
  return (
    <SectionCard
      title={t("title")}
      action={
        <Button variant="secondary" size="sm" icon={Plus}>
          {t("link")}
        </Button>
      }
    >
      {articles.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-black/8 dark:divide-white/[.145]">
          {articles.map((article) => (
            <li key={article.id} className="flex items-center gap-2.5 py-2 text-sm first:pt-0 last:pb-0">
              <BookOpen aria-hidden className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{article.title}</span>
              <span className={`text-xs ${STATUS_CLASSES[article.status]}`}>{t(`status.${article.status}`)}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
