import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import type { DepartmentTeamLoad } from "@/app/_lib/issues/use-department-overview"
import { shortName } from "./short-name"
import { SideSection } from "./SideSection"

/** Open issues per person, the busiest first. */
export const TeamLoadSection = ({ load }: { load: DepartmentTeamLoad[] }) => {
  const t = useTranslations("department.overview.team")
  return (
    <SideSection title={t("title")}>
      {load.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {load.map(({ person, open, late }) => (
            <li key={person.id} className="flex items-center gap-2 text-sm">
              <Avatar name={person.name} decorative />
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{shortName(person.name)}</span>
              <span className="text-xs whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                {t("open", { count: open })}
                {late > 0 && <span className="text-red-600 dark:text-red-400"> · {t("late", { count: late })}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SideSection>
  )
}
