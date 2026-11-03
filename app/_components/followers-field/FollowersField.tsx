"use client"

import type { ReactNode } from "react"
import { Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import {
  FollowersNotes,
  FollowersPicker,
  RemoveFollowerButton,
  resolveFollowers,
  type DepartmentRef,
  type FollowerCandidate,
  type FollowersValue,
} from "./FollowersPicker"

export type { FollowerCandidate, FollowersValue } from "./FollowersPicker"

type FollowersFieldProps = {
  /** The add button's id; prefixes the ids inside. */
  id: string
  /** Everyone who can be picked; the departments on offer are the ones these people belong to. */
  people: FollowerCandidate[]
  /** The department the followed item belongs to: anyone outside it gets it shared. */
  department: DepartmentRef
  value: FollowersValue
  onChange: (value: FollowersValue) => void
}

type FollowerChipProps = {
  children: ReactNode
  leading: ReactNode
  /** Outside the followed item's department: adding it shares the item. */
  outside: boolean
  /** Next to the name, e.g. the department of someone outside. */
  tag?: string
  onRemove: () => void
  removeLabel: string
}

const FollowerChip = ({ children, leading, outside, tag, onRemove, removeLabel }: FollowerChipProps) => (
  <span
    className={`inline-flex h-7 max-w-full items-center gap-1.5 rounded-md border bg-black/[.03] pl-1 text-sm text-black dark:bg-white/[.04] dark:text-zinc-50 ${
      outside ? "border-blue-300 dark:border-blue-900/60" : "border-black/8 dark:border-white/[.145]"
    }`}
  >
    {leading}
    <span className="truncate">{children}</span>
    {tag && <span className="truncate text-xs text-blue-700 dark:text-blue-300">{tag}</span>}
    <RemoveFollowerButton label={removeLabel} onClick={onRemove} />
  </span>
)

/**
 * Picks who follows something: people, whole departments, or a mix of both. What's outside
 * `department` is tagged, and a note says that adding it shares the item.
 */
export const FollowersField = ({ id, people, department, value, onChange }: FollowersFieldProps) => {
  const t = useTranslations("followersField")
  const labelId = `${id}-label`
  const { isOutside, followers, followedDepartments } = resolveFollowers(people, department, value)

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium text-black dark:text-zinc-50">
        {t("label")}
        <span className="ml-1.5 text-xs font-normal text-zinc-500 dark:text-zinc-400">{t("hint")}</span>
      </span>

      <FollowersPicker id={id} people={people} department={department} value={value} onChange={onChange}>
        {({ open, panelId, toggle }) => (
          <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-black/8 bg-white p-1 dark:border-white/[.145] dark:bg-black">
            {followedDepartments.map((item) => (
              <FollowerChip
                key={`department-${item.id}`}
                leading={<Users aria-hidden size={16} className="ml-0.5 shrink-0 text-zinc-500 dark:text-zinc-400" />}
                outside={item.id !== department.id}
                onRemove={() => onChange({ ...value, departmentIds: value.departmentIds.filter((departmentId) => departmentId !== item.id) })}
                removeLabel={t("remove", { name: item.name })}
              >
                {item.name}
              </FollowerChip>
            ))}
            {followers.map((person) => {
              const outside = isOutside(person)
              return (
                <FollowerChip
                  key={`person-${person.id}`}
                  leading={<Avatar name={person.name} color={person.avatarColor} decorative />}
                  outside={outside}
                  tag={outside ? person.departments[0]?.name : undefined}
                  onRemove={() => onChange({ ...value, personIds: value.personIds.filter((personId) => personId !== person.id) })}
                  removeLabel={t("remove", { name: person.name })}
                >
                  {person.name}
                </FollowerChip>
              )
            })}
            <button
              id={id}
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={toggle}
              className="h-7 min-w-16 flex-1 cursor-pointer rounded-md px-1.5 text-left text-sm text-zinc-500 outline-none hover:text-black focus-visible:outline-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
            >
              {t("add")}
            </button>
          </div>
        )}
      </FollowersPicker>

      <FollowersNotes people={people} department={department} value={value} />
    </div>
  )
}
