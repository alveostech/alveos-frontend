import type { ReactNode } from "react"
import Link from "next/link"
import { Folder } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Chip } from "@/app/_components/chip/Chip"
import { StatusKindLegend, StatusKindProgress } from "@/app/_components/status-kind-progress/StatusKindProgress"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ProjectHealth, ProjectSummary } from "@/app/_lib/issues/types"

// Members shown as avatars before the rest fold into "+N".
const MAX_AVATARS = 3

const HEALTH_CLASSES: Record<ProjectHealth, string> = {
  atRisk: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  onTrack: "bg-green-50 text-green-800 dark:bg-green-500/15 dark:text-green-300",
  quiet: "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300",
  empty: "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300",
}

type ProjectCardProps = {
  project: ProjectSummary
  href: string
  /** A control in the top-right corner, above the card's link — e.g. a `PinButton`. */
  action?: ReactNode
}

/**
 * A project in a grid: name, lead department and end date, health, description,
 * progress by status kind, departments, members and the assistant's note. The whole
 * card is a link; a project with no issues yet gets a dashed border and a hint
 * instead of its description.
 */
export const ProjectCard = ({ project, href, action }: ProjectCardProps) => {
  const t = useTranslations("projectCard")
  const format = useFormatter()
  const { open, waiting, done } = project.issueCounts
  const total = open + waiting + done
  const empty = total === 0
  const lead = project.endDate
    ? t("leadUntil", {
        department: project.leadDepartment.name,
        date: format.dateTime(fromDateKey(project.endDate), { day: "numeric", month: "short" }),
      })
    : t("lead", { department: project.leadDepartment.name })

  return (
    // `group` reveals an unpinned PinButton on hover or focus.
    <article
      className={`group relative flex h-full flex-col gap-3 rounded-xl border bg-white p-4 transition-colors focus-within:border-black/25 hover:border-black/25 dark:bg-black dark:focus-within:border-white/30 dark:hover:border-white/30 ${
        empty ? "border-dashed border-black/15 dark:border-white/20" : "border-black/8 dark:border-white/[.145]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300">
          <Folder aria-hidden className="size-[18px]" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {/* Stretched over the whole card, so the card is one big link. */}
          <Link
            href={href}
            className="truncate font-semibold text-black outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-black dark:text-zinc-50 dark:focus-visible:after:outline-zinc-50"
          >
            {project.name}
          </Link>
          <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{lead}</span>
        </div>
        <span className={`rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${HEALTH_CLASSES[project.health]}`}>
          {t(`health.${project.health}`)}
        </span>
        {action && <span className="relative z-10 -mt-1 -mr-1 flex">{action}</span>}
      </div>

      <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
        {empty ? t("empty") : project.description}
      </p>

      <div className="flex items-center gap-3">
        <span className="flex-1">
          <StatusKindProgress counts={project.issueCounts} />
        </span>
        <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          {format.number(empty ? 0 : done / total, { style: "percent" })}
        </span>
      </div>

      {empty ? (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("issues", { count: 0 })}</span>
      ) : (
        <StatusKindLegend counts={project.issueCounts} />
      )}

      <div className="flex items-center gap-2.5">
        <div className="flex min-w-0 flex-wrap gap-1.5">
          {project.departments.map((department) => (
            <Chip key={department.id}>{department.name}</Chip>
          ))}
        </div>
        <span className="ml-auto shrink-0">
          <AvatarStack names={project.members.map((member) => member.name)} size="md" max={MAX_AVATARS} />
        </span>
      </div>

      {project.insight && (
        <span className="flex">
          <AiBadge size="sm">{project.insight}</AiBadge>
        </span>
      )}
    </article>
  )
}
