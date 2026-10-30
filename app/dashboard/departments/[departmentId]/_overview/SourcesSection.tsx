import Link from "next/link"
import { FileText, Folder, Mail, Phone, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { REQUEST_CHANNELS, type RequestChannel } from "@/app/_lib/issues/department-overview-mock"
import type { DepartmentOverviewData } from "@/app/_lib/issues/use-department-overview"

const CHANNEL_ICONS: Record<RequestChannel, LucideIcon> = {
  publicForm: FileText,
  email: Mail,
  calls: Phone,
}

const ROW_CLASSES =
  "flex items-center gap-2.5 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 dark:border-white/[.145] dark:bg-white/[.03]"

type SourcesSectionProps = {
  channels: Record<RequestChannel, number>
  projects: DepartmentOverviewData["projects"]
}

/** Where this week's requests came from: each channel, then the projects the department is in. */
export const SourcesSection = ({ channels, projects }: SourcesSectionProps) => {
  const t = useTranslations("department.overview.sources")
  const format = useFormatter()

  return (
    <SectionCard
      title={t("title")}
      action={<span className="text-xs text-zinc-500 dark:text-zinc-400">{t("period")}</span>}
    >
      <ul className="flex flex-col gap-2 text-sm">
        {REQUEST_CHANNELS.map((channel) => {
          const Icon = CHANNEL_ICONS[channel]
          return (
            <li key={channel} className={ROW_CLASSES}>
              <Icon aria-hidden className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{t(`channels.${channel}`)}</span>
              <span className="font-semibold tabular-nums text-black dark:text-zinc-50">{format.number(channels[channel])}</span>
            </li>
          )
        })}
      </ul>

      <div className="mt-1 flex items-center gap-1.5 border-t border-black/8 pt-4 dark:border-white/[.145]">
        <Folder aria-hidden className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-black dark:text-zinc-50">{t("inProjects")}</h3>
      </div>
      {projects.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noProjects")}</p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {projects.map((project) => (
            <li key={project.id} className={ROW_CLASSES}>
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="min-w-0 flex-1 truncate text-black hover:underline dark:text-zinc-50"
              >
                {project.name}
              </Link>
              <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {t("projectIssues", { count: project.issues })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
