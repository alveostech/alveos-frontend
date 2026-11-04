import { Pin } from "lucide-react"
import { useTranslations } from "next-intl"

type PinButtonProps = {
  pinned: boolean
  onToggle: () => void
  /** What gets pinned, for screen readers, e.g. the view's name. */
  name: string
  /** Off: always shown, e.g. alone in a page header with no row to hover. */
  revealOnHover?: boolean
  /** Sized like a small square `Button`, to sit beside others in a page header: its square fills on hover, white on the dark theme. The icon is filled when pinned; always shown. */
  boxed?: boolean
}

/**
 * Pins something (e.g. a view) to the sidebar. Unpinned, it shows only while
 * its `group` parent is hovered or focused within; pinned, it stays visible, filled.
 */
export const PinButton = ({ pinned, onToggle, name, revealOnHover = true, boxed = false }: PinButtonProps) => {
  const t = useTranslations("pinButton")
  const label = pinned ? t("unpin", { name }) : t("pin", { name })

  if (boxed) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={pinned}
        aria-label={label}
        title={label}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-black transition-colors duration-150 ease-in-out hover:border-black hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-black active:bg-zinc-800 dark:text-zinc-50 dark:hover:border-zinc-50 dark:hover:bg-zinc-50 dark:hover:text-black dark:focus-visible:outline-zinc-50 dark:active:bg-zinc-200"
      >
        <Pin aria-hidden className={`size-4 rotate-45 ${pinned ? "fill-current" : ""}`} />
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={pinned}
      aria-label={label}
      title={label}
      className={`flex size-6 shrink-0 cursor-pointer items-center justify-center rounded transition-opacity hover:bg-black/5 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-black dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50 ${
        pinned
          ? "text-black dark:text-zinc-50"
          : `text-zinc-400 hover:text-black dark:text-zinc-500 dark:hover:text-zinc-50 ${
              revealOnHover ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : ""
            }`
      }`}
    >
      <Pin aria-hidden className={`size-3.5 rotate-45 ${pinned ? "fill-current" : ""}`} />
    </button>
  )
}
