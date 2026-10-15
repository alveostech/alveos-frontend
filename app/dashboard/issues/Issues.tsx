"use client"

import { useEffect, useEffectEvent, useMemo, useState, type ReactNode } from "react"
import { AtSign, Columns3, Keyboard, LayoutGrid, Pencil, Plus, RotateCcw, Search, UserRound, Users, type LucideIcon } from "lucide-react"
import { useNow, useTranslations } from "next-intl"
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useDocumentTop } from "@/app/_hooks/use-document-top"
import { useMediaQuery } from "@/app/_hooks/use-media-query"
import { BoardLayoutModal } from "@/app/_components/board-layout-modal/BoardLayoutModal"
import { Button } from "@/app/_components/button/Button"
import { CommandPalette, type CommandPaletteItem } from "@/app/_components/command-palette/CommandPalette"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { IssueStateIcon, PriorityBadge } from "@/app/_components/issue-card/IssueFields"
import { IssueDetail, issueCommentFieldId } from "@/app/_components/issue-detail/IssueDetail"
import {
  IssueViewModal,
  VIEW_ICON_COMPONENTS,
  type IssueViewDraft,
} from "@/app/_components/issue-view-modal/IssueViewModal"
import { NewIssueModal, type NewIssueDraft, type NewIssueMode } from "@/app/_components/new-issue-modal/NewIssueModal"
import { NewTicketAssistedDrawer } from "@/app/_components/new-ticket-form/NewTicketAssistedDrawer"
import { NewTicketDrawer } from "@/app/_components/new-ticket-form/NewTicketDrawer"
import type { NewTicket } from "@/app/_components/new-ticket-form/use-new-ticket-draft"
import { ShortcutsModal } from "@/app/_components/shortcuts-modal/ShortcutsModal"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { issuesStore, ticketEnv, useIssuesState, type NewIssue } from "@/app/_lib/issues/issues-store"
import { latestMention } from "@/app/_lib/issues/mentions"
import { MOCK_VIEWERS } from "@/app/_lib/issues/mock-data"
import { prefsStore, useIssuePrefs } from "@/app/_lib/issues/prefs-store"
import { defaultsFromQuery, filterIssues, type QueryContext } from "@/app/_lib/issues/query"
import { awaitsDecisionFrom } from "@/app/_lib/issues/ticket-engine"
import type { Issue, IssuePriority, IssueStatus } from "@/app/_lib/issues/types"
import {
  BUILT_IN_VIEW_DEFINITIONS,
  byDueThenUpdate,
  byRecentUpdate,
  customViewDefinition,
  laneOf,
  laneOrder,
  segmentMatches,
  segmentsFor,
  visibleLanes,
  type BoardId,
  type BuiltInViewId,
  type CustomView,
  type LaneId,
  type SegmentId,
  type ViewDefinition,
} from "@/app/_lib/issues/views"
import { FilterPills } from "./FilterPills"
import { IssuesPageProvider, type IssuesPageContextValue } from "./issues-context"
import { IssuesToolbar } from "./IssuesToolbar"
import { BoardView } from "./_views/BoardView"
import { OpenedFooter, StatusFooter, UpdatedFooter } from "./_views/card-footers"
import { useLaneInfo } from "./_views/lanes"
import { MentionFooter } from "./_views/MentionFooter"
import { OverviewView } from "./_views/OverviewView"
import { SplitView } from "./_views/SplitView"

type DialogKind = "none" | "new" | "compose" | "assist" | "view" | "layout" | "palette" | "shortcuts"

const VIEW_PANEL_ID = "issues-view-panel"
const WIDE_QUERY = "(min-width: 1024px)"

const BUILT_IN_VIEW_ICONS: Record<BuiltInViewId, LucideIcon> = {
  overview: LayoutGrid,
  mine: UserRound,
  team: Users,
  mentions: AtSign,
}

const effectiveQuery = (view: ViewDefinition, query: string) => [view.fixed, query].join(" ").trim()

/**
 * The issues tracker: views as tabs (overview, boards, mentions, saved
 * views), a filter bar, and the issue detail in a
 * drawer — or beside the list in split views. View, filter and open issue
 * live in the URL, so refresh, back and shared links keep them.
 */
export const Issues = () => {
  const t = useTranslations("issues")
  const tStatus = useTranslations("issueFields.status")
  const tPriority = useTranslations("issueFields.priority")
  const { user } = useSession()
  const me = user?.name || user?.email || ""
  const state = useIssuesState()
  const prefs = useIssuePrefs()
  const clock = useNow({ updateInterval: 60_000 }).getTime()
  const wide = useMediaQuery(WIDE_QUERY)
  const laneInfo = useLaneInfo()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const [url, setUrl] = useQueryStates(
    { view: parseAsString.withDefault("overview"), q: parseAsString, issue: parseAsInteger },
    { history: "push" },
  )
  // Read in this visit: they stay under "Unread" until the view or segment changes.
  const [readNow, setReadNow] = useState<ReadonlySet<number>>(new Set())
  const [dialog, setDialog] = useState<DialogKind>("none")
  const [viewDialog, setViewDialog] = useState<{ view: CustomView | null, initial?: IssueViewDraft }>({ view: null })
  const [drawerIssueId, setDrawerIssueId] = useState<number | null>(null)
  // What the popup picked; kept on close, so the creation drawer doesn't empty as it slides out.
  const [composeDraft, setComposeDraft] = useState<NewIssueDraft | null>(null)
  const showSkeleton = useDelayedFlag(!state.ready, 1000)
  const setPanel = useDocumentTop<HTMLDivElement>("--board-top")

  useEffect(() => {
    if (me) {
      issuesStore.seed(me)
    }
  }, [me])

  // The background job of the mock: reminders, escalations, SLA events, automatic closure.
  useEffect(() => {
    if (state.ready) {
      issuesStore.tick(clock)
    }
  }, [clock, state.ready])

  const issues = state.issues
  const meta = state.meta
  // The clock ticks once a minute; never let it lag behind the latest edit,
  // or a change made seconds ago would read "in 12 seconds".
  const now = issues.reduce((latest, issue) => Math.max(latest, issue.updatedAt), clock)
  const stars = useMemo(() => new Set(prefs.stars), [prefs.stars])
  const awaitingMyApproval = useMemo(() => {
    const env = ticketEnv(state, clock)
    return new Set(state.issues.filter((issue) => awaitsDecisionFrom(issue, me, env)).map((issue) => issue.id))
  }, [state, clock, me])
  const queryContext: QueryContext = { me, stars, currentDrop: meta.drops.current, now, awaitingMyApproval }

  const views = [...BUILT_IN_VIEW_DEFINITIONS, ...prefs.customViews.map(customViewDefinition)]
  const view = views.find((item) => item.id === url.view) ?? views[0]
  const query = url.q ?? view.defaultQuery
  const customView = prefs.customViews.find((item) => item.id === view.id) ?? null

  const isUnread = (issue: Issue) => {
    const mention = latestMention(issue, me)
    return !!mention && (prefs.seen[issue.id] ?? 0) < mention.at
  }
  const segmentOf = (item: ViewDefinition): SegmentId | null =>
    item.segment ? (prefs.segments[item.id] ?? item.segment) : null
  // My work also holds what waits for my approval, even when it isn't assigned to me.
  const approvalLaneShown = visibleLanes("mine", prefs.layouts.mine).includes("_approve")
  const listFor = (item: ViewDefinition, itemQuery: string) => {
    const own = filterIssues(issues, effectiveQuery(item, itemQuery), queryContext)
    const base =
      item.board === "mine" && approvalLaneShown
        ? [
            ...own,
            ...filterIssues(issues, `approval:@me ${itemQuery}`.trim(), queryContext).filter((issue) => !own.includes(issue)),
          ]
        : own
    const segment = segmentOf(item)
    const unread = (issue: Issue) => isUnread(issue) || (item.id === view.id && readNow.has(issue.id))
    return { base, list: segment ? base.filter((issue) => segmentMatches(segment, issue, unread)) : base }
  }
  const { base, list } = listFor(view, query)
  const segment = segmentOf(view)
  const unreadCount = filterIssues(issues, "mentions:@me", queryContext).filter(isUnread).length

  // Board views with a single visible lane show it as a list with the detail beside it.
  const board: BoardId | null = view.board ?? null
  const lanes = board ? visibleLanes(board, prefs.layouts[board]) : []
  const singleLane: LaneId | null = board && lanes.length === 1 ? lanes[0] : null
  const laneContext = { now, stars, awaitingMyApproval }

  const splitIssues: Issue[] | null =
    view.layout === "split"
      ? view.id === "mentions"
        ? [...list].sort((a, b) => (latestMention(b, me)?.at ?? 0) - (latestMention(a, me)?.at ?? 0))
        : [...list].sort(view.sortByDue ? byDueThenUpdate : byRecentUpdate)
      : singleLane && board
        ? list.filter((issue) => laneOf(board, issue, new Set(lanes), laneContext) === singleLane).sort(byRecentUpdate)
        : null
  const paneActive = wide && splitIssues !== null
  const inPane = paneActive && splitIssues?.some((issue) => issue.id === url.issue)
  const drawerTarget = url.issue !== null && !inPane && issues.some((issue) => issue.id === url.issue) ? url.issue : null
  // Kept apart from the open flag, so the drawer keeps its content while it slides out.
  if (drawerTarget !== null && drawerTarget !== drawerIssueId) {
    setDrawerIssueId(drawerTarget)
  }
  const drawerIssue = issues.find((issue) => issue.id === drawerIssueId) ?? null

  /* ---------- actions ---------- */

  const openIssue = (id: number) => {
    if (paneActive && url.issue === id && splitIssues?.some((issue) => issue.id === id)) {
      void setUrl({ issue: null })
      return
    }
    if (view.id === "mentions") {
      prefsStore.markSeen(id)
      setReadNow((current) => new Set(current).add(id))
    }
    void setUrl({ issue: id })
  }
  const closeIssue = () => void setUrl({ issue: null })

  const goToView = (viewId: string, options?: { query?: string, segment?: string }) => {
    if (options?.segment) {
      prefsStore.setSegment(viewId, options.segment as SegmentId)
    }
    setReadNow(new Set())
    void setUrl({ view: viewId, q: options?.query ?? null, issue: null })
  }

  const toggleStar = (id: number) => {
    const starred = prefsStore.toggleStar(id)
    showToast(starred ? t("toast.starred", { id }) : t("toast.unstarred", { id }))
  }

  const create = (input: Pick<NewIssue, "title" | "status" | "priority" | "type" | "audience" | "body" | "due" | "tasks">) => {
    const defaults = defaultsFromQuery(effectiveQuery(view, query), queryContext)
    const id = issuesStore.create({ ...defaults, ...input, priority: input.priority ?? defaults.priority }, me)
    showToast(t("toast.created", { id }))
    return id
  }

  const moveToStatus = (issue: Issue, status: IssueStatus) => {
    issuesStore.update(issue.id, { status }, me, { type: "status", to: status })
    showToast(t("toast.moved", { id: issue.id, status: tStatus(status) }))
  }

  const setPriority = (issue: Issue, priority: IssuePriority | null) => {
    issuesStore.update(issue.id, { priority }, me, { type: "priority", to: priority })
    showToast(
      priority ? t("toast.priority", { id: issue.id, priority: tPriority(priority) }) : t("toast.priorityRemoved", { id: issue.id }),
    )
  }

  const createFromModal = (draft: NewIssueDraft, mode: NewIssueMode) => {
    // The whole ticket is filled in first, by hand or with the assistant; it's created from the drawer.
    setComposeDraft(draft)
    setDialog(mode === "form" ? "compose" : "assist")
  }

  const createFromForm = (ticket: NewTicket) => {
    const id = create({
      title: ticket.title,
      status: "todo",
      type: ticket.type,
      audience: ticket.audience,
      body: ticket.body,
      priority: ticket.priority,
      due: ticket.due,
      tasks: ticket.tasks.map(({ text, done }) => ({ text, done })),
    })
    if (ticket.favorite) {
      prefsStore.toggleStar(id)
    }
    setDialog("none")
    void setUrl({ issue: id })
  }

  const openViewDialog = (target: CustomView | null, initial?: IssueViewDraft) => {
    setViewDialog({ view: target, initial })
    setDialog("view")
  }

  const setQuery = (next: string) => void setUrl({ q: next, issue: url.issue }, { history: "replace" })

  const context: IssuesPageContextValue = {
    issues,
    meta,
    me,
    now,
    prefs,
    stars,
    queryContext,
    openIssueId: url.issue,
    openIssue,
    closeIssue,
    toggleStar,
    isUnread,
    viewersOf: (id) => MOCK_VIEWERS[id] ?? [],
    showToast,
    quickCreate: create,
    moveToStatus,
    setPriority,
    goToView,
  }

  /* ---------- keyboard ---------- */

  const moveFocus = (direction: 1 | -1) => {
    const items = [
      ...document.querySelectorAll<HTMLElement>(`#${VIEW_PANEL_ID} [data-issue-card], #${VIEW_PANEL_ID} tbody tr[tabindex]`),
    ].filter((item) => item.offsetParent !== null)
    if (items.length === 0) {
      return
    }
    const index = items.indexOf(document.activeElement as HTMLElement)
    const next = index < 0 ? (direction > 0 ? 0 : items.length - 1) : Math.max(0, Math.min(items.length - 1, index + direction))
    items[next].focus()
    items[next].scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault()
      setDialog((current) => (current === "palette" ? "none" : "palette"))
      return
    }
    const active = document.activeElement as HTMLElement | null
    const typing = !!active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable)
    if (typing || event.ctrlKey || event.metaKey || event.altKey) {
      return
    }
    if ((event.key === "c" || event.key === "C") && url.issue !== null) {
      const field = document.getElementById(issueCommentFieldId(url.issue))
      if (field) {
        event.preventDefault()
        field.focus()
        field.scrollIntoView({ block: "center" })
      }
      return
    }
    // Every other shortcut belongs to the page, not to an open dialog.
    if (document.querySelector("dialog[open]")) {
      return
    }
    if (event.key === "?") {
      event.preventDefault()
      setDialog("shortcuts")
    } else if (event.key === "n" || event.key === "N") {
      event.preventDefault()
      setDialog("new")
    } else if (event.key === "j" || event.key === "J") {
      event.preventDefault()
      moveFocus(1)
    } else if (event.key === "k" || event.key === "K") {
      event.preventDefault()
      moveFocus(-1)
    } else if (/^[1-9]$/.test(event.key)) {
      const target = views[Number(event.key) - 1]
      if (target) {
        event.preventDefault()
        goToView(target.id)
      }
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])

  /* ---------- palette ---------- */

  const viewName = (item: ViewDefinition) => (item.builtIn ? t(`views.${item.builtIn}`) : (item.name ?? ""))

  const searchPalette = (text: string): CommandPaletteItem[] => {
    const q = text.trim().toLowerCase()
    const matches = (label: string) => !q || label.toLowerCase().includes(q)
    const items: CommandPaletteItem[] = []
    for (const item of views) {
      const label = viewName(item)
      if (matches(label)) {
        const Icon = item.icon ? VIEW_ICON_COMPONENTS[item.icon] : Columns3
        items.push({ id: `view-${item.id}`, label, kind: t("palette.view"), icon: <Icon size={15} />, onSelect: () => goToView(item.id) })
      }
    }
    const commands: CommandPaletteItem[] = [
      { id: "cmd-new", label: t("palette.newIssue"), kind: t("palette.command"), icon: <Plus size={15} />, shortcut: "N", onSelect: () => setDialog("new") },
      { id: "cmd-view", label: t("palette.newView"), kind: t("palette.command"), icon: <Plus size={15} />, onSelect: () => openViewDialog(null) },
      { id: "cmd-keys", label: t("palette.shortcuts"), kind: t("palette.command"), icon: <Keyboard size={15} />, shortcut: "?", onSelect: () => setDialog("shortcuts") },
    ]
    items.push(...commands.filter((item) => matches(item.label)))
    const number = q.replace(/^#/, "")
    const found = issues
      .filter((issue) => !q || String(issue.id) === number || issue.title.toLowerCase().includes(q))
      .sort((a, b) => Number(a.state !== "open") - Number(b.state !== "open") || byRecentUpdate(a, b))
      .slice(0, q ? 10 : 6)
    for (const issue of found) {
      items.push({
        id: `issue-${issue.id}`,
        label: `#${issue.id} ${issue.title}`,
        kind: t("palette.issue"),
        icon: <IssueStateIcon state={issue.state} />,
        meta: issue.priority ? <PriorityBadge priority={issue.priority} /> : undefined,
        onSelect: () => openIssue(issue.id),
      })
    }
    return items
  }

  /* ---------- rendering ---------- */

  const splitFooter = (issue: Issue): ReactNode => {
    if (view.id === "mentions") {
      return <MentionFooter issue={issue} />
    }
    if (singleLane === "_new") {
      return <OpenedFooter issue={issue} />
    }
    if (singleLane === "_late") {
      return <UpdatedFooter issue={issue} />
    }
    return singleLane && !singleLane.startsWith("_") ? <UpdatedFooter issue={issue} withStatus={false} /> : <StatusFooter issue={issue} />
  }

  const renderView = () => {
    if (splitIssues) {
      const lane = singleLane ? laneInfo(singleLane) : null
      const Icon = view.icon ? VIEW_ICON_COMPONENTS[view.icon] : view.builtIn ? BUILT_IN_VIEW_ICONS[view.builtIn] : AtSign
      return (
        <SplitView
          column={
            lane
              ? {
                  id: singleLane ?? "lane",
                  ...lane,
                  canQuickAdd: singleLane !== "_late" && singleLane !== "_approve",
                  emptyMessage: t("split.emptyLane"),
                }
              : {
                  id: view.id,
                  title: viewName(view),
                  icon: Icon,
                  description:
                    view.id === "mentions"
                      ? t("split.mentionsDescription")
                      : view.sortByDue
                          ? t("split.byDue")
                          : t("split.byUpdate"),
                  emptyMessage: segment
                    ? t(`split.empty.${segment}`)
                    : t("split.emptyLane"),
                }
          }
          issues={splitIssues}
          footerFor={splitFooter}
          paneActive={paneActive}
          onQuickAdd={
            singleLane
              ? (title) =>
                  create({
                    title,
                    status: singleLane.startsWith("_") ? "todo" : (singleLane as IssueStatus),
                    priority: singleLane === "_urgent" ? "urgent" : undefined,
                  })
              : undefined
          }
        />
      )
    }
    switch (view.layout) {
      case "overview":
        return <OverviewView issues={list} />
      case "board":
      case "columns":
        return (
          <BoardView
            issues={list}
            label={viewName(view)}
            mode={board ? { kind: "lanes", board } : { kind: view.columnsBy ?? "status" }}
            sortByDue={view.sortByDue}
          />
        )
      default:
        return null
    }
  }

  const layoutLanes = board
    ? laneOrder(board, prefs.layouts[board]).map((lane) => {
        const shown = new Set([...lanes, lane])
        return {
          id: lane,
          ...laneInfo(lane),
          count: list.filter((issue) => laneOf(board, issue, shown, laneContext) === lane).length,
        }
      })
    : []

  const tabs = (
    <div className="mt-3 -mb-px flex items-end gap-1 overflow-x-auto">
      <FilterTabs
        label={t("views.label")}
        controls={VIEW_PANEL_ID}
        value={view.id}
        onChange={(id) => goToView(id)}
        items={views.map((item) => ({
          value: item.id,
          label: viewName(item),
          icon: item.builtIn ? BUILT_IN_VIEW_ICONS[item.builtIn] : item.icon ? VIEW_ICON_COMPONENTS[item.icon] : undefined,
          count: !state.ready || item.layout === "overview" ? undefined : item.id === "mentions" ? unreadCount : listFor(item, item.id === view.id ? query : item.defaultQuery).list.length,
        }))}
      />
      {customView && (
        <Button
          variant="ghost"
          size="sm"
          square
          icon={Pencil}
          className="mb-1 size-7!"
          aria-label={t("views.edit", { name: customView.name })}
          title={t("views.edit", { name: customView.name })}
          onClick={() => openViewDialog(customView)}
        />
      )}
      <Button variant="ghost" size="sm" icon={Plus} className="mb-1 shrink-0 text-zinc-500!" onClick={() => openViewDialog(null)}>
        {t("views.new")}
      </Button>
      {state.ready && (
        <div className="mb-1 ml-auto flex shrink-0 items-center gap-2 pl-3">
          {url.q !== null && url.q !== view.defaultQuery && (
            <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => void setUrl({ q: null })}>
              {t("toolbar.reset")}
            </Button>
          )}
          {board && (
            <Button size="sm" variant="secondary" icon={Columns3} onClick={() => setDialog("layout")}>
              <span className="hidden sm:inline">{t("actions.layout")}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  )

  // From md up the page itself never scrolls: the board columns fill the
  // viewport and scroll on their own. Below md they stack and the page scrolls.
  // `relative` makes this the containing block of absolutely positioned bits
  // (e.g. avatars' screen-reader names), so they can't stretch the document.
  return (
    <div className="relative flex min-w-0 flex-1 md:h-dvh md:overflow-hidden">
      <DashboardPage
        title={t("title")}
        headerActions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={Search}
              onClick={() => setDialog("palette")}
              className="hidden md:inline-flex md:w-[21rem] [&>span]:w-full"
            >
              <span className="mr-auto">{t("actions.goTo")}</span>
              <kbd className="rounded border border-black/8 px-1 font-sans text-[11px] text-zinc-500 dark:border-white/[.145]">Ctrl K</kbd>
            </Button>
            <Button size="sm" icon={Plus} onClick={() => setDialog("new")}>
              <span className="hidden sm:inline">{t("actions.newIssue")}</span>
            </Button>
          </>
        }
        headerBottom={tabs}
      >
        {!state.ready ? (
          showSkeleton && <Skeleton count={6} />
        ) : (
          <IssuesPageProvider value={context}>
            <div className="flex flex-col gap-3">
              {!view.simple && <IssuesToolbar query={query} onQueryChange={setQuery} />}
              {segment && (
                <FilterPills
                  label={t("segments.label")}
                  value={segment}
                  onChange={(next) => {
                    prefsStore.setSegment(view.id, next)
                    setReadNow(new Set())
                  }}
                  items={segmentsFor(view).map((item) => ({
                    value: item,
                    label: t(`segments.${item}`),
                    count: base.filter((issue) => segmentMatches(item, issue, isUnread)).length,
                    alert: item === "urgent",
                  }))}
                />
              )}
              <div
                ref={setPanel}
                id={VIEW_PANEL_ID}
                role="tabpanel"
                aria-label={viewName(view)}
              >
                {renderView()}
              </div>
            </div>

            <Drawer open={drawerTarget !== null} onClose={closeIssue} size="lg" title={drawerIssue ? t("drawer.title", { id: drawerIssue.id }) : ""}>
              {drawerIssue && (
                <IssueDetail
                  key={drawerIssue.id}
                  issue={drawerIssue}
                  issues={issues}
                  meta={meta}
                  me={me}
                  now={now}
                  starred={stars.has(drawerIssue.id)}
                  onToggleStar={() => toggleStar(drawerIssue.id)}
                  viewers={MOCK_VIEWERS[drawerIssue.id] ?? []}
                  onOpenIssue={openIssue}
                />
              )}
            </Drawer>
          </IssuesPageProvider>
        )}

        <NewIssueModal open={dialog === "new"} onClose={() => setDialog("none")} onCreate={createFromModal} />

        <NewTicketDrawer
          open={dialog === "compose"}
          onClose={() => setDialog("none")}
          initial={composeDraft}
          requester={me}
          onCreate={createFromForm}
        />

        <NewTicketAssistedDrawer
          open={dialog === "assist"}
          onClose={() => setDialog("none")}
          initial={composeDraft}
          requester={me}
          onCreate={createFromForm}
        />

        <IssueViewModal
          open={dialog === "view"}
          onClose={() => setDialog("none")}
          view={viewDialog.view}
          initial={viewDialog.initial}
          countOpen={(text) => filterIssues(issues, text, queryContext).filter((issue) => issue.state === "open").length}
          team={meta.team}
          labels={meta.labels.map((label) => label.name)}
          onSave={(saved) => {
            const existed = prefs.customViews.some((item) => item.id === saved.id)
            prefsStore.saveCustomView(saved)
            setDialog("none")
            goToView(saved.id)
            showToast(existed ? t("toast.viewUpdated") : t("toast.viewCreated", { name: saved.name }))
          }}
          onDelete={(id) => {
            const name = prefs.customViews.find((item) => item.id === id)?.name ?? ""
            prefsStore.deleteCustomView(id)
            setDialog("none")
            goToView("overview")
            showToast(t("toast.viewDeleted", { name }))
          }}
        />

        {board && (
          <BoardLayoutModal
            open={dialog === "layout"}
            onClose={() => setDialog("none")}
            boardName={viewName(view)}
            lanes={layoutLanes}
            hidden={prefs.layouts[board]?.hidden ?? []}
            onChange={(order, hidden) => prefsStore.setLayout(board, { order: order as LaneId[], hidden: hidden as LaneId[] })}
            onReset={() => {
              prefsStore.setLayout(board, undefined)
              showToast(t("toast.layoutReset"))
            }}
          />
        )}

        <CommandPalette open={dialog === "palette"} onClose={() => setDialog("none")} search={searchPalette} />

        <ShortcutsModal
          open={dialog === "shortcuts"}
          onClose={() => setDialog("none")}
          shortcuts={[
            { keys: ["Ctrl", "K"], description: t("shortcuts.palette") },
            { keys: ["N"], description: t("shortcuts.newIssue") },
            { keys: ["J", "K"], description: t("shortcuts.move") },
            { keys: ["Enter"], description: t("shortcuts.open") },
            { keys: ["C"], description: t("shortcuts.comment") },
            { keys: ["1–9"], description: t("shortcuts.tabs") },
            { keys: ["Esc"], description: t("shortcuts.close") },
            { keys: ["?"], description: t("shortcuts.help") },
          ]}
        />

        <Toast toast={toast} onDismiss={dismissToast} />
      </DashboardPage>
    </div>
  )
}
