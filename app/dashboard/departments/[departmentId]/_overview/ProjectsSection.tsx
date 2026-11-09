import Link from "next/link"
import { Folder } from "lucide-react"
import { useTranslations } from "next-intl"
import type { DepartmentOverviewData } from "@/app/_lib/issues/use-department-overview"
import { SideSection } from "./SideSection"

/** The projects the department is in; "See all" leads to the projects page. */
export const ProjectsSection = ({ projects }: { projects: DepartmentOverviewData["projects"] }) => {
  const t = useTranslations("department.overview.projects")

  return (
    <SideSection
      title={t("title")}
      aside={
        <Link href="/dashboard/projects" className="hover:text-black dark:hover:text-zinc-50">
          {t("seeAll")}
        </Link>
      }
    >
      {projects.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {projects.map((project) => (
            <li key={project.id} className="flex items-center gap-2 text-sm">
              <Folder aria-hidden className="size-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="min-w-0 flex-1 truncate text-black hover:underline dark:text-zinc-50"
              >
                {project.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SideSection>
  )
}
