import type { ReactNode } from "react"
import { IconCircle } from "@/app/_components/icon-circle/IconCircle"

type SourceRowProps = {
  /** A 17px lucide icon. */
  icon: ReactNode
  name: string
  detail: string
  count: ReactNode
  /** e.g. a `LegendDot` with "Live". */
  status: ReactNode
}

/** One channel requests arrive through, with how many came in and whether it's live. */
export const SourceRow = ({ icon, name, detail, count, status }: SourceRowProps) => (
  <div className="flex items-center gap-3 py-[9px] text-[13px] text-zinc-800 dark:text-[#e4e4e7]">
    <IconCircle>{icon}</IconCircle>
    <div className="flex min-w-0 flex-1 flex-col">
      <span className="truncate font-medium">{name}</span>
      <span className="truncate text-xs text-zinc-500 dark:text-[#a1a1aa]">{detail}</span>
    </div>
    <span className="min-w-8 shrink-0 text-right tabular-nums">{count}</span>
    <span className="w-16 shrink-0 text-xs">{status}</span>
  </div>
)
