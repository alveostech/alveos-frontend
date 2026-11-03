"use client"

import type { ReactNode } from "react"
import { Plus, Users, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import {
  FollowersNotes,
  FollowersPicker,
  resolveFollowers,
  type DepartmentRef,
  type FollowerCandidate,
  type FollowersValue,
} from "./FollowersPicker"

type FollowersAvatarsProps = {
  /** The add button's id; prefixes the ids inside. */
  id: string
  /** Everyone who can be picked; the departments on offer are the ones these people belong to. */
  people: FollowerCandidate[]
  /** The department the followed item belongs to: anyone outside it gets it shared. */
  department: DepartmentRef
  value: FollowersValue
  onChange: (value: FollowersValue) => void
}

/** A whole department, the size of an `Avatar`, with an icon where a person has initials. */
const DepartmentDot = ({ name }: { name: string }) => (
  <span
    title={name}
    className="inline-grid size-5 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-600 ring-2 ring-white dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-950"
  >
    <Users aria-hidden size={12} />
    <span className="sr-only">{name}</span>
  </span>
)

type RemovableDotProps = {
  children: ReactNode
  label: string
  onRemove: () => void
}

/**
 * A dot with a small remove button on its corner, shown under the mouse or the keyboard's focus. Without
 * a mouse the button takes no taps, so touching a dot can't remove it by accident: the add button's panel can.
 * `after` grows the target past the 12px button, short of the next dot.
 */
const RemovableDot = ({ children, label, onRemove }: RemovableDotProps) => (
  <span className="group/dot relative inline-grid shrink-0">
    {children}
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onRemove}
      className="pointer-events-none absolute -top-1 -right-1 grid size-3 cursor-pointer place-items-center rounded-full bg-zinc-800 text-white opacity-0 ring-1 ring-white transition-opacity after:absolute after:-inset-0.5 group-hover/dot:pointer-events-auto group-hover/dot:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:bg-zinc-50 dark:text-black dark:ring-zinc-950 dark:focus-visible:outline-zinc-50"
    >
      <X aria-hidden size={8} strokeWidth={3} />
    </button>
  </span>
)

/**
 * Who follows something as a compact row of dots, for tight spots like a properties list: a person's
 * avatar or a department's icon, with a remove button on hover. The add button's panel lists them too.
 */
export const FollowersAvatars = ({ id, people, department, value, onChange }: FollowersAvatarsProps) => {
  const t = useTranslations("followersField")
  const { followers, followedDepartments } = resolveFollowers(people, department, value)

  // The removed dot's button goes away with the focus: it moves to the add button.
  const remove = (next: FollowersValue) => {
    onChange(next)
    document.getElementById(id)?.focus()
  }

  return (
    <div role="group" aria-label={t("label")} className="flex w-full flex-col gap-1.5">
      <FollowersPicker id={id} people={people} department={department} value={value} onChange={onChange} listFollowed>
        {({ open, panelId, toggle }) => (
          <div className="flex min-h-8 flex-wrap items-center gap-1.5 px-2">
            {followedDepartments.map((item) => (
              <RemovableDot
                key={`department-${item.id}`}
                label={t("remove", { name: item.name })}
                onRemove={() => remove({ ...value, departmentIds: value.departmentIds.filter((departmentId) => departmentId !== item.id) })}
              >
                <DepartmentDot name={item.name} />
              </RemovableDot>
            ))}
            {followers.map((person) => (
              <RemovableDot
                key={`person-${person.id}`}
                label={t("remove", { name: person.name })}
                onRemove={() => remove({ ...value, personIds: value.personIds.filter((personId) => personId !== person.id) })}
              >
                <Avatar name={person.name} color={person.avatarColor} />
              </RemovableDot>
            ))}
            {/* `after` grows the target past the 20px dot. */}
            <button
              id={id}
              type="button"
              aria-label={t("addFollower")}
              title={t("addFollower")}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={toggle}
              className="relative grid size-5 shrink-0 cursor-pointer place-items-center rounded-full border border-zinc-400 text-zinc-500 transition-colors after:absolute after:-inset-1 hover:border-black hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-zinc-500 dark:text-zinc-400 dark:hover:border-zinc-50 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
            >
              <Plus aria-hidden size={12} />
            </button>
          </div>
        )}
      </FollowersPicker>

      <FollowersNotes people={people} department={department} value={value} className="px-2" />
    </div>
  )
}
