"use client"

import { useState, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"

export type IssueSwimlane = {
  id: string
  title: string
  /** A short fact after the title, e.g. "14 issues". */
  meta?: string
  /** A small outlined tag after the title, e.g. "Lead". */
  badge?: string
  /** The lane's own board, e.g. an `IssueBoard` of one department's statuses. */
  content: ReactNode
}

/**
 * One collapsible row per group (e.g. per department), each holding its own
 * board — for issues whose columns differ by group. All rows start open.
 */
export const IssueSwimlanes = ({ lanes }: { lanes: IssueSwimlane[] }) => {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())

  const toggle = (laneId: string) =>
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(laneId)) {
        next.delete(laneId)
      } else {
        next.add(laneId)
      }
      return next
    })

  return (
    <div className="flex flex-col gap-3">
      {lanes.map((lane) => {
        const open = !collapsed.has(lane.id)
        const contentId = `issue-swimlane-${lane.id}`
        return (
          <section
            key={lane.id}
            aria-label={lane.title}
            className="flex flex-col gap-3 rounded-xl border border-black/8 p-3 dark:border-white/[.145]"
          >
            <h3>
              <button
                type="button"
                onClick={() => toggle(lane.id)}
                aria-expanded={open}
                aria-controls={contentId}
                className="flex cursor-pointer items-center gap-2 rounded text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
              >
                <ChevronDown aria-hidden className={`size-4 transition-transform ${open ? "" : "-rotate-90"}`} />
                {lane.title}
                {lane.meta && <span className="font-normal text-zinc-500 dark:text-zinc-400">{lane.meta}</span>}
                {lane.badge && (
                  <span className="rounded border border-black/10 px-1.5 text-[11px] font-medium text-zinc-500 dark:border-white/15 dark:text-zinc-400">
                    {lane.badge}
                  </span>
                )}
              </button>
            </h3>
            {open && <div id={contentId}>{lane.content}</div>}
          </section>
        )
      })}
    </div>
  )
}
