"use client"

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react"
import { Eye, Search, Users, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, type AvatarColor } from "@/app/_components/avatar/Avatar"
import { Input } from "@/app/_components/input/Input"

type DepartmentRef = { id: number, name: string }

export type FollowerCandidate = {
  id: number
  name: string
  avatarColor?: AvatarColor
  departments: DepartmentRef[]
}

/** Who follows something: people and whole departments, by id. */
export type FollowersValue = { personIds: number[], departmentIds: number[] }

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

// Space between the field and the panel, in px.
const PANEL_GAP = 4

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
    <button
      type="button"
      aria-label={removeLabel}
      onClick={onRemove}
      className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-500 transition-colors hover:text-black focus-visible:outline-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
    >
      <X aria-hidden size={14} />
    </button>
  </span>
)

/**
 * Picks who follows something: people, whole departments, or a mix of both. What's outside
 * `department` is tagged, and a note says that adding it shares the item.
 */
export const FollowersField = ({ id, people, department, value, onChange }: FollowersFieldProps) => {
  const t = useTranslations("followersField")
  const tSelect = useTranslations("select")
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = `${id}-panel`
  const searchId = `${id}-search`
  const labelId = `${id}-label`

  const normalizedQuery = query.trim().toLowerCase()
  const matches = (text: string) => text.toLowerCase().includes(normalizedQuery)
  const isOutside = (person: FollowerCandidate) => !person.departments.some(({ id: departmentId }) => departmentId === department.id)

  const followers = value.personIds.flatMap((personId) => people.filter((person) => person.id === personId))
  const outsiders = followers.filter(isOutside)
  const shownPeople = people.filter(
    (person) => !value.personIds.includes(person.id) && (matches(person.name) || person.departments.some(({ name }) => matches(name))),
  )

  // Every department someone belongs to, the followed item's first.
  const departments = [...new Map(people.flatMap((person) => person.departments).map((item) => [item.id, item])).values()]
  const memberCountOf = (departmentId: number) =>
    people.filter((person) => person.departments.some((item) => item.id === departmentId)).length
  const followedDepartments = value.departmentIds.flatMap((departmentId) => departments.filter((item) => item.id === departmentId))
  const outsideDepartments = followedDepartments.filter((item) => item.id !== department.id)
  const shownDepartments = departments
    .filter((item) => !value.departmentIds.includes(item.id) && matches(item.name))
    .sort((a, b) => Number(b.id === department.id) - Number(a.id === department.id))

  const reset = () => {
    setOpen(false)
    setQuery("")
  }

  const close = () => {
    reset()
    document.getElementById(id)?.focus()
  }

  const addDepartment = (departmentId: number) => {
    onChange({ ...value, departmentIds: [...value.departmentIds, departmentId] })
    close()
  }

  const addPerson = (personId: number) => {
    onChange({ ...value, personIds: [...value.personIds, personId] })
    close()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // prevented so that a surrounding dialog stays open
    if (event.key === "Escape" && open) {
      event.preventDefault()
      close()
    }
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      // picks the first match instead of submitting the surrounding form
      event.preventDefault()
      if (shownPeople[0]) {
        addPerson(shownPeople[0].id)
      } else if (shownDepartments[0]) {
        addDepartment(shownDepartments[0].id)
      }
    }
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      reset()
    }
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery("")
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open])

  // In the top layer, like Select's list, so a Modal's scrolling body can't clip it.
  useLayoutEffect(() => {
    const field = containerRef.current
    const panel = panelRef.current
    if (!open || !field || !panel) {
      return
    }

    // Re-placed as a search narrows the list; already shown and focused by then.
    if (!panel.matches(":popover-open")) {
      panel.showPopover()
      document.getElementById(searchId)?.focus()
    }

    const place = () => {
      const rect = field.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const openAbove = spaceBelow < panel.offsetHeight + PANEL_GAP && rect.top > spaceBelow
      panel.style.left = `${rect.left}px`
      panel.style.width = `${rect.width}px`
      panel.style.top = openAbove
        ? `${rect.top - panel.offsetHeight - PANEL_GAP}px`
        : `${rect.bottom + PANEL_GAP}px`
    }

    place()
    // capture: also catches scrolling inside any ancestor, not just the page
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [open, shownPeople.length, shownDepartments.length, followers.length, followedDepartments.length, searchId])

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium text-black dark:text-zinc-50">
        {t("label")}
        <span className="ml-1.5 text-xs font-normal text-zinc-500 dark:text-zinc-400">{t("hint")}</span>
      </span>

      <div ref={containerRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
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
            onClick={() => (open ? close() : setOpen(true))}
            className="h-7 min-w-16 flex-1 cursor-pointer rounded-md px-1.5 text-left text-sm text-zinc-500 outline-none hover:text-black focus-visible:outline-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
          >
            {t("add")}
          </button>
        </div>

        {open && (
          // `inset-auto` drops the popover's default `inset: 0`; `place()` sets top, left and width
          <div
            ref={panelRef}
            id={panelId}
            popover="manual"
            className="fixed inset-auto flex flex-col gap-1 rounded-lg border border-black/8 bg-white p-1.5 shadow-lg dark:border-white/[.145] dark:bg-black"
          >
            <Input
              id={searchId}
              size="sm"
              autoComplete="off"
              aria-label={t("search")}
              placeholder={t("search")}
              prepend={<Search aria-hidden size={14} />}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
            <ul className="max-h-52 overflow-auto">
              {shownPeople.length === 0 && shownDepartments.length === 0 && (
                <li className="px-2.5 py-2 text-sm text-zinc-500">{tSelect("noResults")}</li>
              )}
              {shownPeople.map((person) => {
                const home = person.departments.find((item) => item.id === department.id) ?? person.departments[0]
                return (
                  <li key={person.id}>
                    <button
                      type="button"
                      onClick={() => addPerson(person.id)}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-black outline-none hover:bg-black/5 focus-visible:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                    >
                      <Avatar name={person.name} color={person.avatarColor} decorative />
                      <span className="min-w-0 truncate">{person.name}</span>
                      <span className="ml-auto shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                        {!isOutside(person) ? home?.name : home ? t("shares", { department: home.name }) : t("sharesNoDepartment")}
                      </span>
                    </button>
                  </li>
                )
              })}
              {shownDepartments.map((item, index) => (
                <li
                  key={item.id}
                  className={index === 0 && shownPeople.length > 0 ? "mt-1 border-t border-black/8 pt-1 dark:border-white/[.145]" : undefined}
                >
                  <button
                    type="button"
                    onClick={() => addDepartment(item.id)}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-black outline-none hover:bg-black/5 focus-visible:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                  >
                    <Users aria-hidden size={16} className="shrink-0 text-zinc-500 dark:text-zinc-400" />
                    <span className="min-w-0 truncate">{item.name}</span>
                    <span className="ml-auto shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                      {t("peopleCount", { count: memberCountOf(item.id) })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {outsiders.length > 0 && (
        <p className="flex items-start gap-1.5 text-xs text-blue-700 dark:text-blue-300">
          <Eye aria-hidden className="mt-px size-3.5 shrink-0" />
          {t("outsideNote", { count: outsiders.length, name: outsiders[0].name, department: department.name })}
        </p>
      )}
      {outsideDepartments.length > 0 && (
        <p className="flex items-start gap-1.5 text-xs text-blue-700 dark:text-blue-300">
          <Eye aria-hidden className="mt-px size-3.5 shrink-0" />
          {t("outsideDepartmentNote", { count: outsideDepartments.length, name: outsideDepartments[0].name })}
        </p>
      )}
    </div>
  )
}
