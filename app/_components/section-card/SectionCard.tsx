import { useId, type ReactNode } from "react"

type SectionCardTone = "default" | "danger"

const TITLE_TONE_CLASSES: Record<SectionCardTone, string> = {
  default: "text-black dark:text-zinc-50",
  danger: "text-red-700 dark:text-red-400",
}

type SectionCardProps = {
  title: string
  /** A small icon before the title, e.g. for an AI-found section. */
  icon?: ReactNode
  /** A short fact next to the title, e.g. "36 issues · 58% done". */
  meta?: ReactNode
  /** A control on the right of the title row, e.g. a small secondary button. */
  action?: ReactNode
  /** `danger` colours the title, e.g. for overdue work. */
  tone?: SectionCardTone
  children: ReactNode
}

/** A titled, bordered block of an overview page (e.g. About, Progress, Recent activity). */
export const SectionCard = ({ title, icon, meta, action, tone = "default", children }: SectionCardProps) => {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      data-panel
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-black/8 bg-white p-4 dark:border-line dark:bg-surface"
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 id={titleId} className={`flex items-center gap-1.5 text-card-title font-medium ${TITLE_TONE_CLASSES[tone]}`}>
          {icon}
          {title}
        </h2>
        {meta && <span className="text-xs text-zinc-500 dark:text-zinc-400">{meta}</span>}
        {action && <span className="ml-auto">{action}</span>}
      </div>
      {children}
    </section>
  )
}
