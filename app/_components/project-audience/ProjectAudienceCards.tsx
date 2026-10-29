"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Chip } from "@/app/_components/chip/Chip"
import { DepartmentDot } from "@/app/_components/department-chip/DepartmentChip"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import type { ProjectAudience } from "@/app/_lib/issues/people-mock"

const Muted = ({ children }: { children: ReactNode }) => (
  <span className="text-xs text-zinc-500 dark:text-zinc-400">{children}</span>
)

const RoleRow = ({ label, people }: { label: string, people: { name: string }[] }) => (
  <li className="flex items-center justify-between gap-2.5 py-2.5">
    <Chip tone="accent">{label}</Chip>
    {people.length > 0 && <AvatarStack names={people.map(({ name }) => name)} size="md" />}
  </li>
)

/** Who supervises the project through their role (org admins, lead department admins), whatever its members. */
export const SupervisionCard = ({ audience }: { audience: ProjectAudience }) => {
  const t = useTranslations("projectAudience.supervision")
  return (
    <SectionCard title={t("title")} action={<Muted>{t("meta")}</Muted>}>
      <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
        <RoleRow label={t("orgAdmins")} people={audience.orgAdmins} />
        <RoleRow label={t("departmentAdmins")} people={audience.leadAdmins} />
      </ul>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {t.rich("note", {
          link: (chunks) => (
            <Link href="/dashboard/organization/departments" className="underline underline-offset-2 hover:text-black dark:hover:text-zinc-50">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </SectionCard>
  )
}

/** Per department, how many people see the project: its members and the admins who see it through their role. */
export const WhoSeesItCard = ({ audience }: { audience: ProjectAudience }) => {
  const t = useTranslations("projectAudience.visible")
  return (
    <SectionCard title={t("title")} action={<Muted>{t("meta")}</Muted>}>
      <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
        {audience.hidden.map(({ department, hidden, total }) => {
          const visible = total - hidden
          return (
            <li key={department.id} className="flex items-center gap-2.5 py-2.5 text-sm">
              <DepartmentDot departmentId={department.id} />
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{department.name}</span>
              <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
                {visible === 0 ? t("none") : visible === total ? t("all", { total }) : t("ofTotal", { visible, total })}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("note")}</p>
    </SectionCard>
  )
}
