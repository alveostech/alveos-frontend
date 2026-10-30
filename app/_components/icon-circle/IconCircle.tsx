import type { ReactNode } from "react"

export type IconCircleSize = "sm" | "md"

type IconCircleProps = {
  /** A lucide icon, already sized. */
  children: ReactNode
  size?: IconCircleSize
}

const SIZE_CLASSES: Record<IconCircleSize, string> = {
  sm: "size-[34px]",
  md: "size-[38px]",
}

/** A round, outlined holder for an icon in front of a row — not clickable. Dark-only for now. */
export const IconCircle = ({ children, size = "md" }: IconCircleProps) => (
  <span
    aria-hidden
    className={`flex shrink-0 items-center justify-center rounded-full border border-[#333333] bg-[#232327] text-[#d4d4d8] ${SIZE_CLASSES[size]}`}
  >
    {children}
  </span>
)
