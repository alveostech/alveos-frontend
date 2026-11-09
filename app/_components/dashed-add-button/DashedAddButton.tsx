import type { ButtonHTMLAttributes } from "react"
import { Plus } from "lucide-react"

/** `md` is a pill for people and departments; `sm` is a small square-cornered one, e.g. for labels. */
export type DashedAddButtonSize = "md" | "sm"

const SIZE_CLASSES: Record<DashedAddButtonSize, string> = {
  md: "h-8 rounded-full px-2.5 text-sm",
  sm: "h-7 rounded-md px-2.5 text-xs",
}

type DashedAddButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: DashedAddButtonSize
}

/** "+ Add…" with a dashed border: a value that is still empty and can be added. */
export const DashedAddButton = ({ size = "md", className, children, ...props }: DashedAddButtonProps) => (
  <button
    type="button"
    className={`inline-flex shrink-0 cursor-pointer items-center gap-1 border border-dashed border-black/20 bg-transparent text-zinc-500 transition-colors hover:bg-black/5 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-line-strong dark:text-[#8b8b95] dark:hover:bg-white/5 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50 ${SIZE_CLASSES[size]} ${className ?? ""}`}
    {...props}
  >
    <Plus aria-hidden className={size === "sm" ? "size-3" : "size-3.5"} strokeWidth={2} />
    {children}
  </button>
)
