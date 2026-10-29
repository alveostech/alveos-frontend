"use client"

import { useTranslations } from "next-intl"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type Role = OrganizationUserPublicSchema["role"]
type Membership = OrganizationUserPublicSchema["departments"][number]

type Change = { kind: "gain" | "loss" | "same", text: string }

const CHANGE_MARKS: Record<Change["kind"], { mark: string, className: string }> = {
  gain: { mark: "+", className: "text-green-700 dark:text-green-400" },
  loss: { mark: "−", className: "text-red-600 dark:text-red-400" },
  same: { mark: "=", className: "text-red-600 dark:text-red-400" },
}

type RoleChangesProps = {
  savedRole: Role
  role: Role
  savedMemberships: Membership[]
  memberships: Membership[]
}

/**
 * What an edit of someone's org role and departments gives or takes away, compared with what's
 * saved.
 */
export const RoleChanges = ({ savedRole, role, savedMemberships, memberships }: RoleChangesProps) => {
  const t = useTranslations("roleChanges")
  const savedRoleIn = (departmentId: number) => savedMemberships.find(({ id }) => id === departmentId)?.role

  const changes: Change[] = []
  if (role !== savedRole) {
    changes.push(role === "ADMIN"
      ? { kind: "gain", text: t("changes.becomesOrgAdmin") }
      : { kind: "loss", text: t("changes.losesOrgAdmin") })
  }
  for (const membership of memberships) {
    const before = savedRoleIn(membership.id)
    const department = membership.name
    if (before === undefined) {
      changes.push({ kind: "gain", text: t("changes.joins", { name: department }) })
    }
    if (membership.role === "ADMIN" && before !== "ADMIN") {
      changes.push(
        { kind: "gain", text: t("changes.configures", { name: department }) },
        { kind: "gain", text: t("changes.deletesPublishes", { name: department }) },
        { kind: "gain", text: t("changes.managesPeople", { name: department }) },
      )
    } else if (membership.role !== "ADMIN" && before === "ADMIN") {
      changes.push({ kind: "loss", text: t("changes.losesAdmin", { name: department }) })
    }
  }
  for (const saved of savedMemberships) {
    if (!memberships.some(({ id }) => id === saved.id)) {
      changes.push({ kind: "loss", text: t("changes.leaves", { name: saved.name }) })
    }
  }
  if (changes.length > 0) {
    for (const membership of memberships) {
      if (savedRoleIn(membership.id) === membership.role) {
        changes.push({ kind: "same", text: t("changes.noChange", { name: membership.name }) })
      }
    }
  }

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-black/8 p-4 dark:border-white/[.145]">
      <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{t("title")}</h3>
      {changes.length > 0 ? (
        <ul className="flex flex-col gap-1.5 text-sm text-zinc-800 dark:text-zinc-200">
          {changes.map((change) => (
            <li key={`${change.kind}-${change.text}`} className="flex gap-2">
              <span aria-hidden className={`w-3 shrink-0 text-center ${CHANGE_MARKS[change.kind].className}`}>
                {CHANGE_MARKS[change.kind].mark}
              </span>
              {change.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("nothingChanges")}</p>
      )}
    </section>
  )
}
