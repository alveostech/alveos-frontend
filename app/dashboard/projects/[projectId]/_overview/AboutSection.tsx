import { Lock } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ProjectSummary } from "@/app/_lib/issues/types"

const DATE = { day: "numeric", month: "short", year: "numeric" } as const

type AboutSectionProps = {
  project: ProjectSummary
}

export const AboutSection = ({ project }: AboutSectionProps) => {
  const t = useTranslations("project.about")
  const tProject = useTranslations("project")
  const format = useFormatter()

  // No start date saved: the project started the day it was created.
  const start = fromDateKey(project.startDate ?? project.createdAt)
  const dates = project.endDate
    ? format.dateTimeRange(start, fromDateKey(project.endDate), DATE)
    : t("from", { date: format.dateTime(start, DATE) })

  return (
    <SectionCard title={t("title")}>
      <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{project.description}</p>
      <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
        {dates && (
          <>
            <dt className="text-zinc-500 dark:text-zinc-400">{t("dates")}</dt>
            <dd className="text-black dark:text-zinc-50">{dates}</dd>
          </>
        )}
        <dt className="text-zinc-500 dark:text-zinc-400">{t("lead")}</dt>
        <dd className="text-black dark:text-zinc-50">{project.leadDepartment.name}</dd>
        <dt className="text-zinc-500 dark:text-zinc-400">{t("departments")}</dt>
        <dd className="flex flex-wrap gap-1.5">
          {project.departments.map((department) => (
            <Chip key={department.id}>{department.name}</Chip>
          ))}
        </dd>
      </dl>
      {/* Who can see the project's issues: they are hidden from everyone else. */}
      <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <Lock aria-hidden className="size-3.5 shrink-0" />
        {tProject("visibility", { department: project.leadDepartment.name, count: project.members.length })}
      </p>
    </SectionCard>
  )
}
