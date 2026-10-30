import { Lock } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ProjectSummary } from "@/app/_lib/issues/types"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { KnowledgeSection } from "./KnowledgeSection"

const DATE = { day: "numeric", month: "short", year: "numeric" } as const

// As on the department's About.
const PILL_CLASSES = "inline-flex items-center gap-1.5 rounded-md bg-black/[.04] px-2 py-0.5 text-xs text-zinc-700 dark:bg-white/[.07] dark:text-zinc-300"

type AboutSectionProps = {
  project: ProjectSummary
}

export const AboutSection = ({ project }: AboutSectionProps) => {
  const t = useTranslations("project.about")
  const tProject = useTranslations("project")
  const format = useFormatter()
  const { statuses } = useDepartmentStatuses(project.leadDepartment.id)
  const { issueTypes } = useDepartmentIssueTypes(project.leadDepartment.id)
  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)

  // No start date saved: the project started the day it was created.
  const start = fromDateKey(project.startDate ?? project.createdAt)
  // Both ends in full, year included, rather than a range that drops the start's year.
  const dates = project.endDate
    ? t("range", { start: format.dateTime(start, DATE), end: format.dateTime(fromDateKey(project.endDate), DATE) })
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
        <dd className="flex flex-wrap gap-1.5">
          <Chip>{project.leadDepartment.name}</Chip>
        </dd>
        <dt className="text-zinc-500 dark:text-zinc-400">{t("departments")}</dt>
        <dd className="flex flex-wrap gap-1.5">
          {project.departments.map((department) => (
            <Chip key={department.id}>{department.name}</Chip>
          ))}
        </dd>
        {/* Inherited from the lead department, as its About shows them. */}
        <dt className="pt-0.5 text-zinc-500 dark:text-zinc-400">{t("statuses")}</dt>
        <dd className="flex flex-wrap gap-1.5">
          {statuses.map((status) => (
            <span key={status.id} className={PILL_CLASSES}>
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[status.kind]}`} />
              {status.name}
            </span>
          ))}
        </dd>
        <dt className="pt-0.5 text-zinc-500 dark:text-zinc-400">{t("issueTypes")}</dt>
        <dd className="flex flex-wrap gap-1.5">
          {activeTypes.length > 0
            ? activeTypes.map((issueType) => <span key={issueType.id} className={PILL_CLASSES}>{issueType.name}</span>)
            : <span className="text-zinc-500 dark:text-zinc-400">{t("noTypes")}</span>}
        </dd>
      </dl>
      <KnowledgeSection articles={project.knowledge.articles} />
      {/* Who can see the project's issues: they are hidden from everyone else. As the department's Access. */}
      <div className="flex flex-col gap-3 pt-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-black dark:text-zinc-50">
          {t("access")}
          <Lock aria-hidden className="size-3.5 text-zinc-500 dark:text-zinc-400" />
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {tProject("visibility", { department: project.leadDepartment.name, count: project.members.length })}
        </p>
      </div>
    </SectionCard>
  )
}
