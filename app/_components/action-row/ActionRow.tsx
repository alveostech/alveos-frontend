import type { ReactNode } from "react"

export type ActionRowSize = "sm" | "md"

type ActionRowProps = {
  /** Before the label — a lucide icon, a dot or a `StatusTag`. */
  leading?: ReactNode
  /** After the label — a `StatusTag` or a short muted note. */
  trailing?: ReactNode
  /** `sm` is the floating-chip size. */
  size?: ActionRowSize
  children: ReactNode
}

const SIZE_CLASSES: Record<ActionRowSize, string> = {
  sm: "gap-2 rounded-[14px] px-2.5 py-1.5",
  md: "gap-2.5 rounded-[14px] px-3 py-2.5",
}

/** A one-line item on a dark surface: something that needs doing, with its state. Dark-only for now. */
export const ActionRow = ({ leading, trailing, size = "md", children }: ActionRowProps) => (
  <div className={`flex min-w-0 items-center bg-[#232327] text-[12.8px] text-[#e4e4e7] ${SIZE_CLASSES[size]}`}>
    {leading && <span className="flex shrink-0 items-center text-[#d4d4d8]">{leading}</span>}
    <span className="min-w-0 flex-1 truncate">{children}</span>
    {trailing && <span className="flex shrink-0 items-center">{trailing}</span>}
  </div>
)
