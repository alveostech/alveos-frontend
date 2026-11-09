import type { ReactNode } from "react"

export type StatusTagTone = "attention" | "warning" | "danger"

type StatusTagProps = {
  tone: StatusTagTone
  children: ReactNode
}

// Light: a pale tint of the hue with a deep ink (6.4–8.6:1); dark: a dark tint with a light ink.
const TONE_CLASSES: Record<StatusTagTone, string> = {
  attention: "bg-[#fdf6d3] text-[#6b5000] dark:bg-[#3a3414] dark:text-[#fde68a]",
  warning: "bg-[#fff1e6] text-[#92400e] dark:bg-[#3a2414] dark:text-[#fdba74]",
  danger: "bg-[#ffedea] text-[#831c1e] dark:bg-[#3b1717] dark:text-[#fca5a5]",
}

/** A small filled pill with how urgent something is, e.g. "Review", "25 min", "Breached". */
export const StatusTag = ({ tone, children }: StatusTagProps) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}>
    {children}
  </span>
)
