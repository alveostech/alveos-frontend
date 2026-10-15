import type { ButtonHTMLAttributes } from "react"
import type { LucideIcon } from "lucide-react"

/** Shared with chips that open a menu, so a menu trigger looks like the others. */
export const OPTION_CHIP_CLASSES =
  "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE4E3] bg-white px-2.5 text-[13px] text-[#12201F] transition-colors hover:bg-[#F2F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"

type OptionChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon
  /** A small coloured square before the text, e.g. the ticket type's colour. */
  swatch?: string
}

/** A value picked earlier, shown as a chip that changes it on click. Always light. */
export const OptionChip = ({ icon: Icon, swatch, className, children, ...props }: OptionChipProps) => (
  <button type="button" className={`${OPTION_CHIP_CLASSES} ${className ?? ""}`} {...props}>
    {Icon && <Icon aria-hidden className="size-3.5 shrink-0 text-[#3D504E]" strokeWidth={2} />}
    {swatch && <OptionSwatch color={swatch} />}
    {children}
  </button>
)

export const OptionSwatch = ({ color }: { color: string }) => (
  <span aria-hidden className="size-3.5 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} />
)
