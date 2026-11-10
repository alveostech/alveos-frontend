"use client"

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Ban,
  ChevronDown,
  Inbox,
  CircleCheck,
  Contrast,
  Folder,
  List,
  ListFilter,
  MoreHorizontal,
  PinOff,
  Users,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { Menu } from "@/app/_components/menu/Menu"
import type { IssueStatusKind } from "@/app/_lib/issues/types"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { SIDEBAR_BESIDE, SIDEBAR_FOCUS_RING, SIDEBAR_LABEL, sidebarEntryColors } from "./sidebar-classes"
import type { SidebarPin } from "./use-pinned-sidebar-items"

// Pins shown before "See more".
const VISIBLE_PINS = 5

const LIST_ID = "sidebar-issues-tree"

// The curve joining a row to the tree's line, and the line running on to the next row.
// Lit, they trace the path from the tree's top to the current entry: in the yellow of the scroll line, and as thick
// as it is at rest (2px). The widths live with the colours, so a lit row never gets two competing widths.
const ROW_CURVE =
  "before:pointer-events-none before:absolute before:-top-0.5 before:-left-4 before:h-[18px] before:w-3 before:rounded-bl-[9px] before:transition-colors before:duration-200 motion-reduce:before:transition-none"
const ROW_CURVE_COLOR = {
  lit: "before:border-b-2 before:border-l-2 before:border-[#f5d33b]",
  unlit: "before:border-b-[1.5px] before:border-l-[1.5px] before:border-sidebar-tree",
}
const ROW_LINE =
  "after:pointer-events-none after:absolute after:-bottom-0.5 after:-left-4 after:transition-colors after:duration-200 motion-reduce:after:transition-none"
const ROW_LINE_COLOR = {
  lit: "after:border-l-2 after:border-[#f5d33b]",
  unlit: "after:border-l-[1.5px] after:border-sidebar-tree",
}

const ENTRY_CLASSES = `flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13.5px] ${SIDEBAR_FOCUS_RING}`

const ICON_CLASSES = "size-4 shrink-0"

// Statuses are each department's own: only their kind says what they look like.
const STATUS_ICONS: Record<IssueStatusKind, { icon: LucideIcon, className: string }> = {
  // A shade darker in light, where the dark theme's colours fade into the sidebar.
  OPEN: { icon: Contrast, className: "text-blue-600 dark:text-blue-400" },
  WAITING: { icon: Ban, className: "text-orange-600 dark:text-orange-400" },
  DONE: { icon: CircleCheck, className: "fill-emerald-600 text-white dark:fill-emerald-500 dark:text-black" },
}

const pinIcon = ({ kind, status }: SidebarPin) => {
  if (status) {
    const { icon: Icon, className } = STATUS_ICONS[status.kind]
    return <Icon role="img" aria-label={status.name} className={`${ICON_CLASSES} ${className}`} strokeWidth={1.8} />
  }
  const Icon = kind === "department" ? Users : kind === "project" ? Folder : ListFilter
  return <Icon aria-hidden className={ICON_CLASSES} strokeWidth={1.8} />
}

/** Where a row sits on the path to the current entry: before it, on it, or off it. */
type PathState = "before" | "current" | "off"

const pathStateOf = (index: number, currentIndex: number): PathState =>
  currentIndex < 0 || index > currentIndex ? "off" : index === currentIndex ? "current" : "before"

const TreeRow = ({
  line,
  path = "off",
  className = "",
  onContextMenu,
  children,
}: {
  /** Off on the tree's last row: its curve closes the tree. */
  line: boolean
  /** Rows before the current entry light their line, the current one its curve. */
  path?: PathState
  className?: string
  onContextMenu?: (event: MouseEvent<HTMLLIElement>) => void
  children: ReactNode
}) => {
  const curveColor = path === "current" ? ROW_CURVE_COLOR.lit : ROW_CURVE_COLOR.unlit
  // On the current row the unlit line starts where the curve bends, or it would paint over the curve's lit top.
  // Before it, the lit line starts where the curve does, 2px above the row: it covers the unlit curve's top,
  // which would show as a grey dot on the path (above the first row, or in the gap between two).
  const lineColor = path === "before"
    ? `${ROW_LINE_COLOR.lit} after:-top-0.5`
    : `${ROW_LINE_COLOR.unlit} ${path === "current" ? "after:top-4" : "after:top-0"}`
  return (
    <li onContextMenu={onContextMenu} className={`relative ${ROW_CURVE} ${curveColor} ${line ? `${ROW_LINE} ${lineColor}` : ""} ${className}`}>
      {children}
    </li>
  )
}

/** A pin's row: right click, or the "⋯" shown on hover and focus, offers removing it. */
const PinRow = ({ pin, line, path }: { pin: SidebarPin, line: boolean, path: PathState }) => {
  const t = useTranslations("sidebar")
  const { togglePin } = usePinnedViews()
  const name = pin.reference ? `${pin.reference} ${pin.label}` : pin.detail ? `${pin.label} · ${pin.detail}` : pin.label
  const menuId = `sidebar-pin-menu-${pin.id.replace(/[^a-z0-9-]/gi, "-")}`

  const openMenu = (event: MouseEvent<HTMLLIElement>) => {
    event.preventDefault()
    event.currentTarget.querySelector<HTMLButtonElement>(`#${CSS.escape(menuId)}`)?.click()
  }

  return (
    // Above the rows after it, while its menu is open.
    <TreeRow line={line} path={path} onContextMenu={openMenu} className="group/pin has-aria-expanded:z-20">
      <Link
        href={pin.href}
        title={name}
        aria-current={pin.active ? "page" : undefined}
        className={`${ENTRY_CLASSES} ${sidebarEntryColors(pin.active)} group-focus-within/pin:pr-9 group-hover/pin:pr-9`}
      >
        {pinIcon(pin)}
        {pin.reference && <span className="shrink-0 text-xs font-normal text-sidebar-meta">{pin.reference}</span>}
        <span className="min-w-0 truncate">{pin.label}</span>
        {pin.detail && <span className="min-w-0 truncate text-xs font-normal text-sidebar-meta">· {pin.detail}</span>}
        {pin.count !== undefined && (
          <span className="ml-auto shrink-0 text-xs font-normal text-sidebar-meta group-focus-within/pin:hidden group-hover/pin:hidden">
            {pin.count}
          </span>
        )}
      </Link>
      <div className="absolute top-1/2 right-0.5 -translate-y-1/2 opacity-0 group-focus-within/pin:opacity-100 group-hover/pin:opacity-100 has-aria-expanded:opacity-100">
        <Menu
          id={menuId}
          align="end"
          trigger={{ variant: "ghost", size: "sm", square: true, icon: MoreHorizontal, "aria-label": t("pinActions", { name }) }}
          items={[{ id: "remove", label: t("removePin"), icon: PinOff, onSelect: () => togglePin(pin.scope, pin.viewId) }]}
        />
      </div>
    </TreeRow>
  )
}

type IssuesTreeContent = {
  allIssues: { label: string, href: string, active: boolean, count?: number }
  pins: SidebarPin[]
}

/** The tree itself: every issue, then what the user pinned. Mounted anew, it starts from the first pins. */
const IssuesTree = ({ id, allIssues, pins }: IssuesTreeContent & { id?: string }) => {
  const t = useTranslations("sidebar")
  const [showAll, setShowAll] = useState(false)
  const shownPins = showAll ? pins : pins.slice(0, VISIBLE_PINS)
  const hasMore = shownPins.length < pins.length
  // Row 0 is "All issues", the pins follow. A current pin hidden behind "See more" lights nothing.
  const currentPin = shownPins.findIndex((pin) => pin.active)
  const currentIndex = allIssues.active ? 0 : currentPin < 0 ? -1 : currentPin + 1

  return (
    // The line starts under the middle of the entry's icon.
    <ul id={id} className="sidebar-reveal relative mt-0.5 mb-1.5 ml-5 flex flex-col gap-0.5 pl-4">
      <TreeRow line={pins.length > 0} path={pathStateOf(0, currentIndex)}>
        <Link
          href={allIssues.href}
          aria-current={allIssues.active ? "page" : undefined}
          className={`${ENTRY_CLASSES} ${sidebarEntryColors(allIssues.active)}`}
        >
          <List aria-hidden className={ICON_CLASSES} strokeWidth={1.8} />
          <span className="min-w-0 truncate">{allIssues.label}</span>
          {allIssues.count !== undefined && <span className="ml-auto shrink-0 text-xs font-normal text-sidebar-meta">{allIssues.count}</span>}
        </Link>
      </TreeRow>

      {shownPins.map((pin, index) => (
        <PinRow key={pin.id} pin={pin} line={hasMore || index < shownPins.length - 1} path={pathStateOf(index + 1, currentIndex)} />
      ))}

      {hasMore && (
        <TreeRow line={false}>
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className={`${ENTRY_CLASSES} ${sidebarEntryColors(false)} w-full cursor-pointer`}
          >
            {t("seeMorePinned", { count: pins.length - shownPins.length })}
          </button>
        </TreeRow>
      )}
    </ul>
  )
}

// Time to cross from the entry to the card without it closing.
const FLYOUT_CLOSE_DELAY_MS = 120

/**
 * The closed sidebar's Issues entry: `link`, with the tree in a card beside it while it's hovered
 * or focused. Placed by hand and fixed, as the sidebar's scrolling list would clip it otherwise.
 */
export const SidebarIssuesFlyout = ({ name, link, allIssues, pins }: IssuesTreeContent & { name: string, link: ReactNode }) => {
  const pathname = usePathname()
  const [position, setPosition] = useState<{ top: number, left: number } | null>(null)
  const [shownOn, setShownOn] = useState(pathname)
  const containerRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const skipNextFocus = useRef(false)

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  // Following a link leaves the card behind.
  if (pathname !== shownOn) {
    setShownOn(pathname)
    setPosition(null)
  }

  const open = () => {
    clearTimeout(closeTimer.current)
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect) {
      setPosition({ top: rect.top, left: rect.right })
    }
  }

  const closeSoon = () => {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setPosition(null), FLYOUT_CLOSE_DELAY_MS)
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      closeSoon()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // A pin's own menu takes Escape first.
    if (event.key === "Escape" && !event.defaultPrevented) {
      setPosition(null)
      // Back on the entry, which focus would open the card again.
      skipNextFocus.current = true
      containerRef.current?.querySelector("a")?.focus()
    }
  }

  const handleFocus = () => {
    if (skipNextFocus.current) {
      skipNextFocus.current = false
      return
    }
    open()
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={open}
      onMouseLeave={closeSoon}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={`rounded-xl ${position ? "bg-sidebar-hover" : ""}`}
    >
      {link}
      {position && (
        // The padding also bridges the gap to the card: the pointer never leaves.
        <div role="group" aria-label={name} style={position} className={`${SIDEBAR_BESIDE} w-[304px]`}>
          <p className={`${SIDEBAR_LABEL} mb-2`}>{name}</p>
          <div className="rounded-2xl border border-sidebar-card-border bg-sidebar-card p-2 shadow-xl">
            <IssuesTree allIssues={allIssues} pins={pins} />
          </div>
        </div>
      )}
    </div>
  )
}

type SidebarIssuesTreeProps = IssuesTreeContent & {
  /** The entry's name. */
  name: string
  open: boolean
  onToggle: () => void
}

/** The open sidebar's Issues entry: it drops down on the tree. */
export const SidebarIssuesTree = ({ name, open, onToggle, allIssues, pins }: SidebarIssuesTreeProps) => {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={LIST_ID}
        className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 text-sm ${sidebarEntryColors(false)} ${SIDEBAR_FOCUS_RING}`}
      >
        <Inbox aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
        <span className="sidebar-reveal min-w-0 truncate">{name}</span>
        <ChevronDown
          aria-hidden
          className={`sidebar-reveal ml-auto size-3.5 shrink-0 text-sidebar-meta transition-transform ${open ? "" : "-rotate-90"}`}
        />
      </button>

      {open && <IssuesTree id={LIST_ID} allIssues={allIssues} pins={pins} />}
    </div>
  )
}
