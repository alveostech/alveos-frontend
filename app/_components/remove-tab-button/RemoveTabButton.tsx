import { X } from "lucide-react"

type RemoveTabButtonProps = {
  onRemove: () => void
  /** What the button does, for screen readers and its tooltip, e.g. "Delete view X200". */
  label: string
}

/** Removes a tab (e.g. a saved view). Shows only while its `group` parent is hovered or focused within. */
export const RemoveTabButton = ({ onRemove, label }: RemoveTabButtonProps) => (
  <button
    type="button"
    onClick={onRemove}
    aria-label={label}
    title={label}
    className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-400 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-black/5 hover:text-black focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-black dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
  >
    <X aria-hidden className="size-3.5" />
  </button>
)
