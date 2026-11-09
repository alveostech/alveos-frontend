"use client"

import type { ReactNode } from "react"
import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

/** Fading backdrop for a `<dialog>`: `starting:` sets where the entry
 * transition begins, `transition-discrete` keeps the dialog rendered until the
 * exit transition ends. */
export const DIALOG_BACKDROP_CLASSES =
  "backdrop:bg-black/0 backdrop:transition-[background-color,display,overlay] backdrop:transition-discrete backdrop:duration-200 open:backdrop:bg-black/50 starting:open:backdrop:bg-black/0"

/** Surface shared by every dialog panel. */
export const DIALOG_PANEL_CLASSES =
  "overflow-hidden border-black/8 bg-white p-0 text-black shadow-xl dark:border-line dark:bg-surface dark:text-zinc-50"

export type DialogChromeProps = {
  title: ReactNode
  description?: ReactNode
  /** Actions, right-aligned below a divider. A submit button for a form in
   * `children` links to it with the `form` attribute. */
  footer?: ReactNode
  /** Controls on the title's row, before the close button; the description then
   * moves under that row, full width. */
  headerActions?: ReactNode
  /** The footer scrolls with the body instead of staying fixed; the header stays fixed. */
  scrollFooter?: boolean
  /** The body takes the space between header and footer as it is, without padding or its own scroll: for
   * content laid out in columns that scroll on their own. */
  splitBody?: boolean
  children: ReactNode
}

/** Header, scrollable body and footer shared by `Modal` and `Drawer`. */
export const DialogChrome = ({
  titleId,
  title,
  description,
  footer,
  headerActions,
  scrollFooter = false,
  splitBody = false,
  children,
  onClose,
}: DialogChromeProps & { titleId: string, onClose: () => void }) => {
  const t = useTranslations("dialog")

  const closeButton = (
    <Button
      variant="ghost"
      size="sm"
      square
      icon={X}
      aria-label={t("close")}
      onClick={onClose}
    />
  )

  const footerElement = footer && (
    <footer className="flex shrink-0 justify-end gap-2 border-t border-black/8 px-6 py-4 dark:border-white/[.145]">
      {footer}
    </footer>
  )

  return (
    <div className="flex h-full max-h-[inherit] flex-col">
      {headerActions ? (
        <header className="shrink-0 border-b border-black/8 px-6 py-4 dark:border-white/[.145]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id={titleId} className="min-w-0 flex-1 text-base font-semibold break-words">
              {title}
            </h2>
            {headerActions}
            {closeButton}
          </div>
          {description && (
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              {description}
            </p>
          )}
        </header>
      ) : (
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-black/8 px-6 py-4 dark:border-white/[.145]">
          <div className="min-w-0 pt-1">
            <h2 id={titleId} className="text-base font-semibold break-words">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {description}
              </p>
            )}
          </div>
          {closeButton}
        </header>
      )}
      {splitBody ? (
        <>
          <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
          {footerElement}
        </>
      ) : scrollFooter ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="px-6 py-5">{children}</div>
          {footerElement}
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footerElement}
        </>
      )}
    </div>
  )
}
