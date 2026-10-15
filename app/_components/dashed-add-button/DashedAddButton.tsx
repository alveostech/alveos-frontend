import type { ButtonHTMLAttributes } from "react"
import { Plus } from "lucide-react"

/** `md` is a pill for people and departments; `sm` is a small square-cornered one, e.g. for labels. */
export type DashedAddButtonSize = "md" | "sm"

const SIZE_CLASSES: Record<DashedAddButtonSize, string> = {
  md: "h-8 rounded-full px-2.5 text-[13px]",
  sm: "h-7 rounded px-2.5 text-xs",
}

type DashedAddButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: DashedAddButtonSize
}

/** "+ Add…" with a dashed border: a value that is still empty and can be added. Always light. */
export const DashedAddButton = ({ size = "md", className, children, ...props }: DashedAddButtonProps) => (
  <button
    type="button"
    className={`inline-flex shrink-0 cursor-pointer items-center gap-1 border border-dashed border-[#B5C4C2] bg-transparent text-[#3D504E] transition-colors hover:bg-[#F2F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670] ${SIZE_CLASSES[size]} ${className ?? ""}`}
    {...props}
  >
    <Plus aria-hidden className={size === "sm" ? "size-3" : "size-3.5"} strokeWidth={2} />
    {children}
  </button>
)
