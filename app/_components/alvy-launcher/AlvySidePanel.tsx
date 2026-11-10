"use client"

import { useEffect, useLayoutEffect, useRef, type PointerEvent } from "react"
import { useRouter } from "next/navigation"
import { Maximize2, Plus, X, Zap } from "lucide-react"
import { useTranslations, type Messages } from "next-intl"
import { AlvyComposer } from "@/app/_components/alvy-composer/AlvyComposer"
import { useAlvyDepartment } from "@/app/_components/alvy-composer/use-alvy-department"
import { useAlvyFiles } from "@/app/_components/alvy-composer/use-alvy-files"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { AssistantConversation } from "@/app/_components/assistant-chat/AssistantConversation"
import { Button } from "@/app/_components/button/Button"
import { HoneycombTexture } from "@/app/_components/honeycomb-texture/HoneycombTexture"
import { useAssistantConversation } from "@/app/_providers/assistant-provider"
import { useTheme } from "@/app/_providers/theme-provider"
import { ALVY_HREF } from "@/app/dashboard/_sidebar/alvyHref"
import type { AlvyFocus } from "./alvy-focus"
import type { AlvyPage } from "./use-alvy-page"

type SuggestionKey = keyof Messages["alvyLauncher"]["suggestions"]

/** A drag of the card by its header: where it started, the offset then, and how far it may go each way. */
type Drag = { pointerX: number, pointerY: number, x: number, y: number, minX: number, maxX: number, minY: number, maxY: number }

/** Closest the dragged card comes to the window's edges. */
const DRAG_MARGIN = 8

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

// What to offer asking first, by what's on screen: a project, department or issue, else the area.
const FOCUS_SUGGESTIONS: Record<AlvyFocus["kind"], SuggestionKey[]> = {
  project: ["projectSummary", "projectOpenIssues", "projectNextSteps"],
  department: ["departmentWeek", "departmentSla", "departmentRecurring"],
  issue: ["issueSummary", "issueSimilar", "issueSolve"],
}

const PAGE_SUGGESTIONS: Record<AlvyPage | "other", SuggestionKey[]> = {
  projects: ["projectsOpenIssues", "projectsBehind"],
  departments: ["departmentsOpenIssues", "departmentsSla"],
  issues: ["issuesAttention", "issuesOverdue"],
  knowledge: ["knowledgeMissing", "knowledgeRecent"],
  insights: ["insightsTrends", "insightsWeek"],
  plugins: ["otherAttention", "otherWeek"],
  organization: ["otherAttention", "otherWeek"],
  other: ["otherAttention", "otherWeek"],
}

// The home's old assistant card: strongest in the bottom-right corner, gone halfway up, so the text above stays clean.
const HONEYCOMB_MASK = "linear-gradient(335deg, #000 0%, #000 22%, transparent 52%)"

const ICON_BUTTON ="border-transparent! text-fg-muted! dark:text-[#8b8b94]! hover:bg-surface-2! hover:text-fg! dark:hover:bg-[#18181b]!"

type AlvySidePanelProps = {
  open: boolean
  onClose: () => void
  /** The project, department or issue on screen: mentioned in the question, and named at the top. */
  focus: AlvyFocus | null
  page: AlvyPage | null
}

/**
 * Alvy beside any dashboard page: the same conversation as the Alvy page, a question box that starts with a
 * mention of what's on screen, and questions to start from for it. Not modal: the page stays usable.
 */
export const AlvySidePanel = ({ open, onClose, focus, page }: AlvySidePanelProps) => {
  const t = useTranslations("alvyLauncher")
  const tComposer = useTranslations("alvyComposer")
  const { theme } = useTheme()
  const router = useRouter()
  const panelRef = useRef<HTMLElement>(null)
  // Where it was dragged to, from its corner; set on the element's `translate`, not in state, so a drag doesn't re-render.
  const offset = useRef({ x: 0, y: 0 })
  const drag = useRef<Drag | null>(null)
  const { activeId, exchanges, ask, reset, confirm, dismiss, stoppable, stop } = useAssistantConversation()
  const { files, ready, rejected, add, remove, clear } = useAlvyFiles()
  const { departments, department, select: selectDepartment } = useAlvyDepartment()
  const mention = focus ? `@${focus.ref} ` : ""
  const suggestions = focus ? FOCUS_SUGGESTIONS[focus.kind] : PAGE_SUGGESTIONS[page ?? "other"]
  const context = focus ? t(`focus.${focus.kind}`, { ref: focus.ref }) : page ? t(`pages.${page}`) : null

  // Opening it puts the caret in the question, after the mention.
  useEffect(() => {
    if (!open) {
      return
    }
    const textarea = panelRef.current?.querySelector("textarea")
    textarea?.focus()
    textarea?.setSelectionRange(textarea.value.length, textarea.value.length)
  }, [open])

  // Each opening starts back in its corner, before it's painted: a drag lasts until it's closed.
  useLayoutEffect(() => {
    if (open && panelRef.current) {
      offset.current = { x: 0, y: 0 }
      panelRef.current.style.translate = ""
    }
  }, [open])

  // Dragged by its header, with a mouse (the card fills a phone's width): not from its buttons, and never out of the window.
  const startDrag = (event: PointerEvent<HTMLElement>) => {
    const panel = panelRef.current
    if (!panel || event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element).closest("button")) {
      return
    }
    const rect = panel.getBoundingClientRect()
    const { x, y } = offset.current
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x,
      y,
      minX: x + DRAG_MARGIN - rect.left,
      maxX: x + window.innerWidth - DRAG_MARGIN - rect.right,
      minY: y + DRAG_MARGIN - rect.top,
      maxY: y + window.innerHeight - DRAG_MARGIN - rect.bottom,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    // no text selected along the way
    event.preventDefault()
  }

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current
    const panel = panelRef.current
    if (!current || !panel) {
      return
    }
    const x = clamp(current.x + event.clientX - current.pointerX, current.minX, current.maxX)
    const y = clamp(current.y + event.clientY - current.pointerY, current.minY, current.maxY)
    offset.current = { x, y }
    panel.style.translate = `${x}px ${y}px`
  }

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (drag.current) {
      drag.current = null
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  // Escape closes it, unless something inside used it first (e.g. the mention list).
  useEffect(() => {
    if (!open) {
      return
    }
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        onClose()
      }
    }
    document.addEventListener("keydown", close)
    return () => document.removeEventListener("keydown", close)
  }, [open, onClose])

  const handleAsk = (question: string) => {
    clear()
    void ask(question, ready, department?.id)
  }

  const handleExpand = () => {
    onClose()
    router.push(activeId === null ? ALVY_HREF : `${ALVY_HREF}?c=${activeId}`)
  }

  return (
    <aside
      ref={panelRef}
      aria-label={t("panelLabel")}
      inert={!open}
      // `data-alvy-panel`: in light it takes the pages' cream ground and hairline edges (globals.css).
      data-alvy-panel
      // Grows out of the corner the pill sat in: scale + fade from the bottom right, a strong ease-out. 560px tall
      // on every page; shorter only when the window can't fit it.
      className={`fixed right-2 bottom-2 isolate z-40 h-[min(560px,calc(100dvh-1rem))] w-[calc(100vw-1rem)] origin-bottom-right flex-col overflow-hidden rounded-[22px] border border-fg/12 dark:border-white/12 bg-linear-to-b from-surface to-surface-sunken text-fg shadow-[0_24px_60px_-12px_rgba(0,0,0,.25)] dark:from-[#121212] dark:to-[#161616] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,.9)] transition-[opacity,scale,display] transition-discrete duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-[opacity,display] sm:right-6 sm:bottom-6 sm:h-[min(560px,calc(100dvh-3rem))] sm:w-[392px] ${
        open ? "flex scale-100 opacity-100 starting:scale-[0.96] starting:opacity-0" : "hidden scale-[0.96] opacity-0"
      }`}
    >
      <HoneycombTexture stroke={theme === "light" ? "rgba(217,185,42,.3)" : "rgba(227,180,0,.17)"} mask={HONEYCOMB_MASK} />

      <header
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="flex shrink-0 items-center gap-2 border-b border-fg/8 dark:border-white/8 py-3 pr-3 pl-2.5 select-none sm:cursor-grab sm:active:cursor-grabbing"
      >
        <AlvyOrb size={30} state={stoppable ? "thinking" : "still"} />
        <h2 className="text-sm font-semibold">{t("title")}</h2>
        <div className="ml-auto flex shrink-0 items-center">
          {exchanges.length > 0 && (
            <Button variant="ghost" size="sm" square icon={Plus} aria-label={t("newConversation")} title={t("newConversation")} onClick={reset} className={ICON_BUTTON} />
          )}
          <Button variant="ghost" size="sm" square icon={Maximize2} aria-label={t("expand")} title={t("expand")} onClick={handleExpand} className={ICON_BUTTON} />
          <Button variant="ghost" size="sm" square icon={X} aria-label={t("close")} title={t("close")} onClick={onClose} className={ICON_BUTTON} />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {exchanges.length > 0 ? (
          <AssistantConversation key={activeId} exchanges={exchanges} active={open} onConfirmAction={confirm} onDismissAction={dismiss} />
        ) : (
          <div className="flex flex-col">
            <p className="text-lg leading-snug font-semibold tracking-[-0.01em]">{t("heading")}</p>
            <p className="mt-1 text-[12.5px] text-fg-muted dark:text-[#8b8b94]">{t("contextHint")}</p>
            <ul className="mt-4 -mx-1.5 flex flex-col gap-0.5">
              {suggestions.map((key) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => handleAsk(t(`suggestions.${key}`, { ref: focus?.ref ?? "" }))}
                    className="w-full cursor-pointer rounded-[10px] px-2.5 py-2 text-left text-[13px] text-fg-soft transition-colors duration-150 outline-none hover:bg-surface dark:hover:bg-[#16161a] hover:text-fg focus-visible:ring-2 focus-visible:ring-accent-line/60"
                  >
                    {t(`suggestions.${key}`, { ref: focus?.ref ?? "" })}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="shrink-0 p-3">
        {/* What Alvy takes the question to be about, right above it. */}
        {context && (
          <span data-alvy-context className="mb-2 ml-1 inline-flex max-w-full truncate rounded-full border border-line dark:border-[#2a2a30] bg-surface-sunken dark:bg-[#0e0e11] px-2.5 py-0.5 text-xs text-fg-soft dark:text-[#b4b4bc]">
            {context}
          </span>
        )}
        {/* Remounted per page, so that it starts with a mention of what's on screen. */}
        <AlvyComposer
          key={mention}
          initialQuestion={mention}
          compact
          onSend={handleAsk}
          files={files}
          rejected={rejected}
          onAddFiles={(added) => void add(added)}
          onRemoveFile={remove}
          onStop={stoppable ? () => void stop() : undefined}
          departments={departments}
          department={department}
          onDepartmentChange={selectDepartment}
        />
        {/* The compact composer leaves out its permissions bar: said here, under it. */}
        <p className="mt-2 mr-1 flex items-center justify-end gap-1.5 text-[11.5px] text-fg-muted">
          <Zap aria-hidden size={12} className="shrink-0 text-accent-fg dark:text-[#e9d27a]" />
          {tComposer("permissions")}
        </p>
      </div>
    </aside>
  )
}
