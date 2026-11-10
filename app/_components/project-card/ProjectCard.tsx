import type { ReactNode } from "react"
import Link from "next/link"
import { Folder } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Chip } from "@/app/_components/chip/Chip"
import { CreatedFooter } from "@/app/_components/created-footer/CreatedFooter"
import { StatusKindLegend, StatusKindProgress } from "@/app/_components/status-kind-progress/StatusKindProgress"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { IssueStatusKind, ProjectSummary } from "@/app/_lib/issues/types"

// Members shown as avatars before the rest fold into "+N".
const MAX_AVATARS = 3

// The bar's and legend's kinds in a compact card.
const UNFINISHED_KINDS: IssueStatusKind[] = ["OPEN", "WAITING"]

type ProjectCardProps = {
  project: ProjectSummary
  href: string
  /** A control in the top-right corner, above the card's link — e.g. a `PinButton`. */
  action?: ReactNode
  /**
   * A tighter card for a three-column grid: no lead line under the name, no done count (the bar and
   * legend show only open and waiting, without a percentage), the members under the departments,
   * and a bottom line with when and by whom it was created.
   */
  compact?: boolean
}

/**
 * A project in a grid: name, lead department and end date, the user's role in it, description,
 * progress by status kind, departments and members. The whole
 * card is a link; a project with no issues yet shows a hint instead of its description.
 */
export const ProjectCard = ({ project, href, action, compact = false }: ProjectCardProps) => {
  const t = useTranslations("projectCard")
  const tRoles = useTranslations("common.roles")
  const format = useFormatter()
  const { OPEN: open, WAITING: waiting, DONE: done } = project.issueCounts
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
      data-panel
      className={`group relative flex h-full flex-col ${compact ? "gap-4" : "gap-3"} rounded-xl border border-black/8 bg-white p-4 transition-colors focus-within:border-black/25 hover:border-black/25 dark:border-white/[.145] dark:bg-black dark:focus-within:border-white/30 dark:hover:border-white/30 ${
        // Like the department card: a coloured top edge that stays put on hover and focus.
        compact
          ? "border-t-4 border-t-emerald-500 hover:border-t-emerald-500 focus-within:border-t-emerald-500 dark:border-t-emerald-500 dark:hover:border-t-emerald-500 dark:focus-within:border-t-emerald-500"
          : ""
      }`}
    >
      <div className={`flex gap-3 ${compact ? "items-center" : "items-start"}`}>
        {/* Compact, sized like the department card's icon. */}
        <span
          className={`flex shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300 ${
            compact ? "size-10" : "size-9"
          }`}
        >
          <Folder aria-hidden className={compact ? "size-5" : "size-[18px]"} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {/* The user's role follows the name; a long name truncates before it. */}
          <div className="flex min-w-0 items-center gap-2">
            {/* Stretched over the whole card, so the card is one big link. */}
            <Link
              href={href}
              className="min-w-0 truncate text-base font-semibold text-black outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-black dark:text-zinc-50 dark:focus-visible:after:outline-zinc-50"
            >
              {project.name}
            </Link>
            {/* Raised next to the name like an exponent, as on the department card. */}
            {project.myRole && (
              <span
                className={`-ml-1 shrink-0 -translate-y-1.5 self-start rounded-full px-1.5 text-[10px] leading-4 font-medium whitespace-nowrap ${
                  project.myRole === "ADMIN"
                    ? "bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300"
                    : "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                }`}
              >
                {tRoles(project.myRole)}
              </span>
            )}
          </div>
          {!compact && <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{lead}</span>}
        </div>
        {action && <span className={`relative z-10 flex ${compact ? "-my-1 -mr-2" : "-mt-1 -mr-1"}`}>{action}</span>}
      </div>

      <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
        {empty ? t("empty") : project.description}
      </p>

      <div className="flex items-center gap-3">
        <span className="flex-1">
          <StatusKindProgress counts={project.issueCounts} kinds={compact ? UNFINISHED_KINDS : undefined} />
        </span>
        {!compact && (
          <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            {format.number(empty ? 0 : done / total, { style: "percent" })}
          </span>
        )}
      </div>

      {empty ? (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("issues", { count: 0 })}</span>
      ) : (
        <StatusKindLegend counts={project.issueCounts} kinds={compact ? UNFINISHED_KINDS : undefined} />
      )}

      {/* Compact, the members drop under the departments: chips on the left, avatars on the right. */}
      <div className={compact ? "flex flex-col gap-2.5" : "flex items-center gap-2.5"}>
        <div className="flex min-w-0 flex-wrap gap-1.5">
          {project.departments.map((department) => (
            <Chip key={department.id}>{department.name}</Chip>
          ))}
        </div>
        <span className="ml-auto shrink-0">
          <AvatarStack names={project.members.map((member) => member.name)} size="md" max={MAX_AVATARS} />
        </span>
      </div>

      {compact && <CreatedFooter createdAt={fromDateKey(project.createdAt)} creator={project.createdBy} />}
    </article>
  )
}
