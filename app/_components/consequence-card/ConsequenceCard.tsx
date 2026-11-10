import { useId, type ReactNode } from "react"
import { Check, TriangleAlert, X } from "lucide-react"

export type Consequence = {
  id: string
  /** `kept` is something that stays safe; `lost` something that changes for people. */
  tone: "kept" | "lost"
  content: ReactNode
}

type ConsequenceCardProps = {
  title: string
  items: Consequence[]
  /** The actions under the list, right-aligned, e.g. Cancel and the destructive confirm. */
  footer: ReactNode
}

const ICON_CLASSES: Record<Consequence["tone"], string> = {
  kept: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  lost: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
}

/** The lines of what an action will do, each marked as kept or lost; also on its own, e.g. inside a dialog. */
export const ConsequenceList = ({ items }: { items: Consequence[] }) => (
  <ul className="flex flex-col gap-2.5">
    {items.map((item) => {
      const Icon = item.tone === "kept" ? Check : X
      return (
        <li key={item.id} className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
          <span aria-hidden className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ${ICON_CLASSES[item.tone]}`}>
            <Icon className="size-3" strokeWidth={2.5} />
          </span>
          <span>{item.content}</span>
        </li>
      )
    })}
  </ul>
)

/** What a destructive action will do, line by line, before confirming it in place. */
export const ConsequenceCard = ({ title, items, footer }: ConsequenceCardProps) => {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/40 p-4 dark:border-red-900/60 dark:bg-red-950/20"
    >
      <h2 id={titleId} className="flex items-center gap-2 text-sm font-semibold text-black dark:text-zinc-50">
        <TriangleAlert aria-hidden className="size-4 shrink-0 text-red-700 dark:text-red-400" />
        {title}
      </h2>
      <ConsequenceList items={items} />
      <div className="flex flex-wrap items-center justify-end gap-2">{footer}</div>
    </section>
  )
}
