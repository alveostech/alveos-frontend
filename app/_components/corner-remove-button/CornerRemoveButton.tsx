import { X } from "lucide-react"

type CornerRemoveButtonProps = {
  /** What the button does, for screen readers and its tooltip. */
  label: string
  onClick: () => void
  /** `sm` sits on a small dot, e.g. an avatar; `md` on a bigger block, e.g. a board's column. */
  size?: CornerRemoveButtonSize
}

type CornerRemoveButtonSize = "sm" | "md"

const SIZE_CLASSES: Record<CornerRemoveButtonSize, string> = {
  sm: "-top-1.5 -right-1.5 size-4",
  md: "-top-2.5 -right-2.5 size-6",
}

/**
 * A round remove button on the corner of its `group/corner` parent (which needs `relative`), shown under
 * the mouse or the keyboard's focus. Without a mouse the button takes no taps, so touching the parent can't
 * remove it by accident: something else must offer that.
 */
export const CornerRemoveButton = ({ label, onClick, size = "sm" }: CornerRemoveButtonProps) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={`pointer-events-none absolute grid cursor-pointer place-items-center rounded-full border border-black/8 bg-white text-black opacity-0 shadow-sm transition-[opacity,background-color] group-hover/corner:pointer-events-auto group-hover/corner:opacity-100 hover:bg-zinc-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-50 ${SIZE_CLASSES[size]}`}
  >
    {size === "sm" ? <X aria-hidden size={10} strokeWidth={2.5} /> : <X aria-hidden size={14} strokeWidth={2.5} />}
  </button>
)
