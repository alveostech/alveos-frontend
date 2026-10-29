import type { ReactNode } from "react"
import { BookOpen } from "lucide-react"
import { useTranslations } from "next-intl"
import type { LinkedArticle } from "@/app/_lib/issues/types"

const STATUS_CLASSES: Record<LinkedArticle["status"], string> = {
  published: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  draft: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
}

type LinkedArticleRowProps = {
  article: LinkedArticle
  /** A control on the right, after the status, e.g. unlink or link. */
  action?: ReactNode
}

/** One knowledge article in a list: title, kind · department · note, and its status. */
export const LinkedArticleRow = ({ article, action }: LinkedArticleRowProps) => {
  const t = useTranslations("linkedArticle")
  const meta = [t(`kinds.${article.kind}`), article.department.name, article.note].filter(Boolean).join(" · ")

  return (
    <div className="flex items-center gap-3 py-2.5">
      <BookOpen aria-hidden className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-black dark:text-zinc-50">{article.title}</span>
        <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{meta}</span>
      </div>
      <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_CLASSES[article.status]}`}>
        {t(`status.${article.status}`)}
      </span>
      {action}
    </div>
  )
}
