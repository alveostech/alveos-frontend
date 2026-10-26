import type { ReactNode } from "react"
import { Check, X } from "lucide-react"

export type UserAccessItem = {
  id: string
  /** `denied` marks something the person can't see. */
  access: "granted" | "denied"
  content: ReactNode
  /** Muted text after the content, e.g. a count. */
  detail?: ReactNode
}

type UserAccessSummaryProps = {
  title: ReactNode
  items: UserAccessItem[]
}

/** What a person can see: a titled list of granted (green) and denied (red) rows. */
export const UserAccessSummary = ({ title, items }: UserAccessSummaryProps) => (
  <section className="flex flex-col gap-3 rounded-xl border border-black/8 bg-black/[.02] p-4 dark:border-white/[.145] dark:bg-white/[.03]">
    <h3 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">{title}</h3>
    <ul className="flex flex-col gap-2.5">
      {items.map(({ id, access, content, detail }) => (
        <li key={id} className="flex items-start gap-3 text-sm text-black dark:text-zinc-50">
          <span
            aria-hidden="true"
            className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
              access === "granted"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400"
            }`}
          >
            {access === "granted" ? <Check size={12} /> : <X size={12} />}
          </span>
          <span>
            {content}
            {detail && <span className="text-zinc-500 dark:text-zinc-400"> · {detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  </section>
)
