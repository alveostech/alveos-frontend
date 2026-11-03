"use client"

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react"
import { Eye, Search, Users, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, type AvatarColor } from "@/app/_components/avatar/Avatar"
import { Input } from "@/app/_components/input/Input"

export type DepartmentRef = { id: number, name: string }

export type FollowerCandidate = {
  id: number
  name: string
  avatarColor?: AvatarColor
  departments: DepartmentRef[]
}

/** Who follows something: people and whole departments, by id. */
export type FollowersValue = { personIds: number[], departmentIds: number[] }

/** Who and what can be followed, and who and what `value` follows, among `people` and their departments. */
export const resolveFollowers = (people: FollowerCandidate[], department: DepartmentRef, value: FollowersValue) => {
  const isOutside = (person: FollowerCandidate) => !person.departments.some(({ id: departmentId }) => departmentId === department.id)
  const followers = value.personIds.flatMap((personId) => people.filter((person) => person.id === personId))
  // Every department someone belongs to.
  const departments = [...new Map(people.flatMap((person) => person.departments).map((item) => [item.id, item])).values()]
  const followedDepartments = value.departmentIds.flatMap((departmentId) => departments.filter((item) => item.id === departmentId))
  return { isOutside, followers, departments, followedDepartments }
}

type RemoveFollowerButtonProps = {
  label: string
  onClick: () => void
}

export const RemoveFollowerButton = ({ label, onClick }: RemoveFollowerButtonProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-500 transition-colors hover:text-black focus-visible:outline-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
  >
    <X aria-hidden size={14} />
  </button>
)

// Space between the field and the panel, in px.
const PANEL_GAP = 4

const DIVIDER_CLASSES = "mt-1 border-t border-black/8 pt-1 dark:border-white/[.145]"

type FollowersPanelProps = {
  id: string
  /** What the panel opens under, and as wide as. */
  anchorRef: RefObject<HTMLElement | null>
  people: FollowerCandidate[]
  department: DepartmentRef
  value: FollowersValue
  onChange: (value: FollowersValue) => void
  /** Lists who's already followed, with a way to remove them, for a field that doesn't. */
  listFollowed: boolean
  onPick: () => void
}

/** Mounted only while open, so a new opening starts with an empty search. */
const FollowersPanel = ({ id, anchorRef, people, department, value, onChange, listFollowed, onPick }: FollowersPanelProps) => {
  const t = useTranslations("followersField")
  const tSelect = useTranslations("select")
  const [query, setQuery] = useState("")
  const panelRef = useRef<HTMLDivElement>(null)
  const searchId = `${id}-search`

  const normalizedQuery = query.trim().toLowerCase()
  const matches = (text: string) => text.toLowerCase().includes(normalizedQuery)
  const { isOutside, followers, departments, followedDepartments } = resolveFollowers(people, department, value)

  const shownPeople = people.filter(
    (person) => !value.personIds.includes(person.id) && (matches(person.name) || person.departments.some(({ name }) => matches(name))),
  )
  const memberCountOf = (departmentId: number) =>
    people.filter((person) => person.departments.some((item) => item.id === departmentId)).length
  // The followed item's department first.
  const shownDepartments = departments
    .filter((item) => !value.departmentIds.includes(item.id) && matches(item.name))
    .sort((a, b) => Number(b.id === department.id) - Number(a.id === department.id))
  const shownFollowedDepartments = listFollowed ? followedDepartments.filter((item) => matches(item.name)) : []
  const shownFollowers = listFollowed ? followers.filter((person) => matches(person.name)) : []
  const hasFollowedRows = shownFollowedDepartments.length + shownFollowers.length > 0

  const addDepartment = (departmentId: number) => {
    onChange({ ...value, departmentIds: [...value.departmentIds, departmentId] })
    onPick()
  }

  const addPerson = (personId: number) => {
    onChange({ ...value, personIds: [...value.personIds, personId] })
    onPick()
  }

  // The removed row's button goes away with the focus: it moves to the search.
  const removeFollowed = (next: FollowersValue) => {
    onChange(next)
    document.getElementById(searchId)?.focus()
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

  // In the top layer, like Select's list, so a Modal's scrolling body can't clip it.
  useLayoutEffect(() => {
    const anchor = anchorRef.current
    const panel = panelRef.current
    if (!anchor || !panel) {
      return
    }

    // Re-placed as a search narrows the list; already shown and focused by then.
    if (!panel.matches(":popover-open")) {
      panel.showPopover()
      document.getElementById(searchId)?.focus()
    }

    const place = () => {
      const rect = anchor.getBoundingClientRect()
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
  }, [anchorRef, shownPeople.length, shownDepartments.length, shownFollowers.length, shownFollowedDepartments.length, value.personIds.length, value.departmentIds.length, searchId])

  return (
    // `inset-auto` drops the popover's default `inset: 0`; `place()` sets top, left and width
    <div
      ref={panelRef}
      id={`${id}-panel`}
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
        {!hasFollowedRows && shownPeople.length === 0 && shownDepartments.length === 0 && (
          <li className="px-2.5 py-2 text-sm text-zinc-500">{tSelect("noResults")}</li>
        )}
        {shownFollowedDepartments.map((item) => (
          <li key={`followed-department-${item.id}`} className="flex items-center gap-2 rounded-md py-0.5 pr-1 pl-2.5 text-sm text-black dark:text-zinc-50">
            <Users aria-hidden size={16} className="shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <RemoveFollowerButton
              label={t("remove", { name: item.name })}
              onClick={() => removeFollowed({ ...value, departmentIds: value.departmentIds.filter((departmentId) => departmentId !== item.id) })}
            />
          </li>
        ))}
        {shownFollowers.map((person) => (
          <li key={`followed-person-${person.id}`} className="flex items-center gap-2 rounded-md py-0.5 pr-1 pl-2.5 text-sm text-black dark:text-zinc-50">
            <Avatar name={person.name} color={person.avatarColor} decorative />
            <span className="min-w-0 flex-1 truncate">{person.name}</span>
            <RemoveFollowerButton
              label={t("remove", { name: person.name })}
              onClick={() => removeFollowed({ ...value, personIds: value.personIds.filter((personId) => personId !== person.id) })}
            />
          </li>
        ))}
        {shownPeople.map((person, index) => {
          const home = person.departments.find((item) => item.id === department.id) ?? person.departments[0]
          return (
            <li key={person.id} className={index === 0 && hasFollowedRows ? DIVIDER_CLASSES : undefined}>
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
            className={index === 0 && (hasFollowedRows || shownPeople.length > 0) ? DIVIDER_CLASSES : undefined}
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
  )
}

type FollowersPickerProps = {
  /** The id of the button that opens the panel, which gets the focus back; prefixes the ids inside. */
  id: string
  /** Everyone who can be picked; the departments on offer are the ones these people belong to. */
  people: FollowerCandidate[]
  /** The department the followed item belongs to: anyone outside it gets it shared. */
  department: DepartmentRef
  value: FollowersValue
  onChange: (value: FollowersValue) => void
  /** Lists who's already followed in the panel, with a way to remove them, for a field that doesn't. */
  listFollowed?: boolean
  /** The field the panel opens under, with the button that opens it. */
  children: (trigger: { open: boolean, panelId: string, toggle: () => void }) => ReactNode
}

/** The search panel for picking people and whole departments, under a field of the caller's. */
export const FollowersPicker = ({ id, people, department, value, onChange, listFollowed = false, children }: FollowersPickerProps) => {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const close = () => {
    setOpen(false)
    document.getElementById(id)?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // prevented so that a surrounding dialog stays open
    if (event.key === "Escape" && open) {
      event.preventDefault()
      close()
    }
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false)
    }
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open])

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
      {children({ open, panelId: `${id}-panel`, toggle: () => (open ? close() : setOpen(true)) })}
      {open && (
        <FollowersPanel
          id={id}
          anchorRef={containerRef}
          people={people}
          department={department}
          value={value}
          onChange={onChange}
          listFollowed={listFollowed}
          onPick={close}
        />
      )}
    </div>
  )
}

type FollowersNotesProps = {
  people: FollowerCandidate[]
  department: DepartmentRef
  value: FollowersValue
  className?: string
}

/** Says that what's outside `department` gets the item shared. */
export const FollowersNotes = ({ people, department, value, className = "" }: FollowersNotesProps) => {
  const t = useTranslations("followersField")
  const { isOutside, followers, followedDepartments } = resolveFollowers(people, department, value)
  const outsiders = followers.filter(isOutside)
  const outsideDepartments = followedDepartments.filter((item) => item.id !== department.id)
  const noteClasses = `flex items-start gap-1.5 text-xs text-blue-700 dark:text-blue-300 ${className}`

  return (
    <>
      {outsiders.length > 0 && (
        <p className={noteClasses}>
          <Eye aria-hidden className="mt-px size-3.5 shrink-0" />
          {t("outsideNote", { count: outsiders.length, name: outsiders[0].name, department: department.name })}
        </p>
      )}
      {outsideDepartments.length > 0 && (
        <p className={noteClasses}>
          <Eye aria-hidden className="mt-px size-3.5 shrink-0" />
          {t("outsideDepartmentNote", { count: outsideDepartments.length, name: outsideDepartments[0].name })}
        </p>
      )}
    </>
  )
}
