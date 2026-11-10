import type { ReactNode } from "react"
import { Check } from "lucide-react"

type PlanCardProps = {
  name: string
  /** Already formatted — e.g. "€39", or a word for a custom price. */
  price: ReactNode
  /** Next to the price — e.g. "per seat / month". */
  priceCaption?: ReactNode
  description?: string
  features: string[]
  /** Highlights the card as the plan in use. */
  current?: boolean
  /** Next to the name — e.g. a "Current plan" chip. */
  badge?: ReactNode
  /** Pinned to the bottom of the card. */
  action?: ReactNode
}

/** One pricing tier, for comparing plans side by side. */
export const PlanCard = ({
  name,
  price,
  priceCaption,
  description,
  features,
  current = false,
  badge,
  action,
}: PlanCardProps) => (
  <section
    data-panel
    className={`flex min-w-0 flex-col gap-4 rounded-lg border bg-white p-5 dark:bg-white/[.03] ${
      current
        ? "border-blue-300 ring-1 ring-blue-300 dark:border-blue-900/60 dark:ring-blue-900/60"
        : "border-black/8 dark:border-white/[.145]"
    }`}
  >
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{name}</h3>
        {badge}
      </div>
      {description && (
        <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{description}</p>
      )}
    </div>
    <p className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="text-2xl font-semibold text-black tabular-nums dark:text-zinc-50">{price}</span>
      {priceCaption && <span className="text-xs text-zinc-500 dark:text-zinc-400">{priceCaption}</span>}
    </p>
    <ul className="flex flex-1 flex-col gap-2">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <Check className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          {feature}
        </li>
      ))}
    </ul>
    {action}
  </section>
)
