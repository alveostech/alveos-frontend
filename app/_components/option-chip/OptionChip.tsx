import type { ButtonHTMLAttributes } from "react"
import type { LucideIcon } from "lucide-react"

/** Matches a `secondary` `sm` Button, so a chip sits in line with a menu trigger beside it. */
export const OPTION_CHIP_CLASSES =
  "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-black/8 bg-white px-3 text-sm font-medium text-black transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"

type OptionChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon
  /** A small coloured square before the text, e.g. the ticket type's colour. */
  swatch?: string
}

/** A value picked earlier, shown as a chip that changes it on click. */
export const OptionChip = ({ icon: Icon, swatch, className, children, ...props }: OptionChipProps) => (
  <button type="button" className={`${OPTION_CHIP_CLASSES} ${className ?? ""}`} {...props}>
    {Icon && <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2} />}
    {swatch && <OptionSwatch color={swatch} />}
    {children}
  </button>
)

export const OptionSwatch = ({ color }: { color: string }) => (
  <span aria-hidden className="size-3.5 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} />
)
