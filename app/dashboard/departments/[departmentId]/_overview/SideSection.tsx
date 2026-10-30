import { useId, type ReactNode } from "react"

type SideSectionProps = {
  title: string
  /** A small icon after the title, e.g. a lock on Access. */
  icon?: ReactNode
  /** On the right of the title: a short fact or a small link. */
  aside?: ReactNode
  children: ReactNode
}

/** A block of the overview's side card: a small title row over its content, split from the next by a divider. */
export const SideSection = ({ title, icon, aside, children }: SideSectionProps) => {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 py-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id={titleId} className="flex items-center gap-1.5 text-sm font-semibold text-black dark:text-zinc-50">
          {title}
          {icon}
        </h2>
        {aside && <span className="text-xs text-zinc-500 dark:text-zinc-400">{aside}</span>}
      </div>
      {children}
    </section>
  )
}
