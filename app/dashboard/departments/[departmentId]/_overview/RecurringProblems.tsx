import { Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import type { DepartmentRecurringProblem } from "@/app/_lib/issues/department-overview-mock"

/**
 * Problems that keep coming back: how often, or that no article covers them yet.
 * A block inside the Work by status card, under its own small heading.
 */
export const RecurringProblems = ({ problems }: { problems: DepartmentRecurringProblem[] }) => {
  const t = useTranslations("department.overview.recurring")
  return (
    <>
      <div className="mt-1 flex items-center justify-between gap-2 border-t border-black/8 pt-4 dark:border-white/[.145]">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-black dark:text-zinc-50">
          <Sparkles aria-hidden className="size-3.5 text-amber-500 dark:text-amber-400" />
          {t("title")}
        </h3>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("period")}</span>
      </div>
      {problems.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {problems.map((problem) => (
            <li
              key={problem.id}
              className="flex items-center gap-2 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 text-sm dark:border-white/[.145] dark:bg-white/[.03]"
            >
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{problem.title}</span>
              {problem.hasArticle
                ? <Chip tone="warning">{t("times", { count: problem.occurrences })}</Chip>
                : <Chip>{t("noArticle")}</Chip>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
