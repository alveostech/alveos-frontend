import { useFormatter, useTranslations } from "next-intl"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { StatusKindLegend, StatusKindProgress } from "@/app/_components/status-kind-progress/StatusKindProgress"
import type { ProjectOverview } from "@/app/_lib/issues/types"

/** The project's issues by department, each split into Open, Waiting and Done. */
export const ProgressSection = ({ progress }: { progress: ProjectOverview["progress"] }) => {
  const t = useTranslations("project.progress")
  const format = useFormatter()
  const total = progress.reduce((sum, row) => sum + row.counts.OPEN + row.counts.WAITING + row.counts.DONE, 0)
  const done = progress.reduce((sum, row) => sum + row.counts.DONE, 0)

  return (
    <SectionCard
      title={t("title")}
      meta={
        total > 0 &&
        t("summary", { count: total, percent: format.number(done / total, { style: "percent" }) })
      }
    >
      {total === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {progress.map((row) => (
            <li key={row.department.id} className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[96px_minmax(0,1fr)_auto]">
              <span className="truncate text-black dark:text-zinc-50">{row.department.name}</span>
              <StatusKindProgress counts={row.counts} />
              <span className="col-start-2 sm:col-start-auto">
                <StatusKindLegend counts={row.counts} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
