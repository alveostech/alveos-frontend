import type { ReactNode } from "react"

export type StatusTagTone = "attention" | "warning" | "danger"

type StatusTagProps = {
  tone: StatusTagTone
  children: ReactNode
}

const TONE_CLASSES: Record<StatusTagTone, string> = {
  attention: "bg-[#3a3414] text-[#fde68a]",
  warning: "bg-[#3a2414] text-[#fdba74]",
  danger: "bg-[#3b1717] text-[#fca5a5]",
}

/** A small filled pill with how urgent something is, e.g. "Review", "25 min", "Breached". Dark-only for now. */
export const StatusTag = ({ tone, children }: StatusTagProps) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}>
    {children}
  </span>
)
