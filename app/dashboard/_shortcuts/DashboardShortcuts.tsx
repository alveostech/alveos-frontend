"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { CircleUserRound, Folders, Keyboard, Moon, Plus, Sparkles, Sun, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { CommandPalette, type CommandPaletteItem } from "@/app/_components/command-palette/CommandPalette"
import { ShortcutsModal, type Shortcut } from "@/app/_components/shortcuts-modal/ShortcutsModal"
import { useMyDepartments } from "@/app/_hooks/use-my-departments"
import { useShortcuts } from "@/app/_hooks/use-shortcuts"
import { useIsMac } from "@/app/_lib/shortcuts/platform"
import { useSession } from "@/app/_providers/session-provider"
import { useTheme } from "@/app/_providers/theme-provider"
import { ALVY_HREF } from "../_sidebar/alvyHref"
import { getVisibleNavItems } from "../_sidebar/nav-items"
import { ShortcutNewIssue } from "./ShortcutNewIssue"

// What J and K step through: a table's clickable rows and a board's cards (by their title, the card's way in),
// plus anything a page marks itself.
const ROW_SELECTOR =
  '[data-dashboard-page] tbody tr[tabindex="0"], [data-dashboard-page] [data-card-id] article > button, [data-dashboard-page] [data-shortcut-row]'

const focusRow = (step: 1 | -1) => {
  const rows = [...document.querySelectorAll<HTMLElement>(ROW_SELECTOR)]
  if (rows.length === 0) {
    return
  }
  const current = rows.findIndex((row) => row.contains(document.activeElement))
  const next = current === -1 ? (step === 1 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, current + step))
  rows[next].focus()
  rows[next].scrollIntoView({ block: "nearest" })
}

/**
 * The dashboard's keyboard shortcuts, on every page: the command palette (⌘K / Ctrl K), New issue (C), the
 * rows of a list (J / K) and the list of shortcuts itself (?). The search field's own (/) lives in SearchBar,
 * a card's move (M) in IssueBoard.
 */
export const DashboardShortcuts = () => {
  const t = useTranslations("shortcuts")
  const tSidebar = useTranslations("sidebar")
  const tNav = useTranslations("sidebar.nav")
  const tIssues = useTranslations("issues.tabs")
  const tUserMenu = useTranslations("userMenu")
  const tNewIssue = useTranslations("newIssueModal")
  const tTheme = useTranslations("themeToggle")
  const router = useRouter()
  const isMac = useIsMac()
  const { user, memberships, activeOrganizationId } = useSession()
  const { theme, setTheme } = useTheme()
  const myDepartments = useMyDepartments()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  // Mounted on the first use, then kept: see ShortcutNewIssue.
  const [newIssue, setNewIssue] = useState<"unused" | "open" | "closed">("unused")
  const closeNewIssue = useCallback(() => setNewIssue("closed"), [])

  const membership = memberships.find((candidate) => candidate.organizationId === activeOrganizationId)
  const navItems = getVisibleNavItems(user?.role, membership?.role)
  // Whoever can reach the issues can create one.
  const canCreateIssues = navItems.some((item) => item.labelKey === "issues")

  useShortcuts([
    { key: "k", mod: true, run: () => setPaletteOpen(true) },
    { key: "?", run: () => setShortcutsOpen(true) },
    {
      key: "c",
      run: () => {
        if (canCreateIssues) {
          setNewIssue("open")
        }
      },
    },
    { key: "j", run: () => focusRow(1) },
    { key: "k", run: () => focusRow(-1) },
  ])

  const view = (id: string, label: string, href: string, icon: CommandPaletteItem["icon"]): CommandPaletteItem => ({
    id,
    label,
    kind: t("kinds.view"),
    icon,
    onSelect: () => router.push(href),
  })

  const items: CommandPaletteItem[] = [
    ...(canCreateIssues ? [view("alvy", "Alvy", ALVY_HREF, <Sparkles className="size-4" />)] : []),
    ...navItems.flatMap((item) => {
      const icon = <item.icon className="size-4" />
      if (item.labelKey !== "issues") {
        return [view(item.href, tNav(item.labelKey), item.href, icon)]
      }
      return (["myWork", "all", "triage", "mentions"] as const).map((tab) =>
        view(`issues-${tab}`, tIssues(tab), `${item.href}/${tab === "myWork" ? "my-work" : tab}`, icon),
      )
    }),
    ...(membership ? [view("projects", tSidebar("projects"), "/dashboard/projects", <Folders className="size-4" />)] : []),
    ...(membership && (membership.role === "ADMIN" || myDepartments.length > 0)
      ? [view("departments", tSidebar("yourDepartments"), "/dashboard/departments", <Users className="size-4" />)]
      : []),
    ...myDepartments.map((department) =>
      view(`department-${department.id}`, department.name, `/dashboard/departments/${department.id}`, <Users className="size-4" />),
    ),
    view("profile", tUserMenu("profile"), "/dashboard/profile", <CircleUserRound className="size-4" />),
    ...(canCreateIssues
      ? [
          {
            id: "new-issue",
            label: tNewIssue("title"),
            kind: t("kinds.command"),
            icon: <Plus className="size-4" />,
            shortcut: "C",
            onSelect: () => setNewIssue("open"),
          },
        ]
      : []),
    {
      id: "theme",
      label: theme === "dark" ? tTheme("light") : tTheme("dark"),
      kind: t("kinds.command"),
      icon: theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />,
      onSelect: () => setTheme(theme === "dark" ? "light" : "dark"),
    },
    {
      id: "shortcuts",
      label: t("title"),
      kind: t("kinds.command"),
      icon: <Keyboard className="size-4" />,
      shortcut: "?",
      onSelect: () => setShortcutsOpen(true),
    },
  ]

  const search = (query: string) => {
    const wanted = query.trim().toLocaleLowerCase()
    return wanted ? items.filter((item) => item.label.toLocaleLowerCase().includes(wanted)) : items
  }

  const shortcuts: Shortcut[] = [
    { keys: [isMac ? "⌘" : "Ctrl", "K"], description: t("list.palette") },
    { keys: ["/"], description: t("list.search") },
    ...(canCreateIssues ? [{ keys: ["C"], description: t("list.newIssue") }] : []),
    { keys: ["J"], description: t("list.nextRow") },
    { keys: ["K"], description: t("list.previousRow") },
    { keys: ["Enter"], description: t("list.open") },
    { keys: ["M"], description: t("list.moveCard") },
    { keys: ["?"], description: t("list.help") },
    { keys: ["Esc"], description: t("list.close") },
  ]

  return (
    <>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} search={search} placeholder={t("palettePlaceholder")} />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} shortcuts={shortcuts} />
      {newIssue !== "unused" && <ShortcutNewIssue open={newIssue === "open"} onClose={closeNewIssue} />}
    </>
  )
}
