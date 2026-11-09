"use client"

import { useCallback, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { Button } from "@/app/_components/button/Button"
import { ALVY_HREF } from "@/app/dashboard/_sidebar/alvyHref"
import { useAlvyFocusValue } from "./alvy-focus"
import { AlvySidePanel } from "./AlvySidePanel"
import { useAlvyPage } from "./use-alvy-page"

// A pill on `Button`, which brings its own classes: the sidebar card's colours, the orb at the left end.
const PILL_CLASSES =
  "h-10! border-line! dark:border-[#26262c]! bg-surface-sunken! dark:bg-[#0c0c0e]! pr-4! pl-1.5! text-[13.5px]! text-fg-soft! dark:text-[#e4e4e7]! shadow-[0_10px_30px_-8px_rgba(0,0,0,.8)] hover:border-line-strong! dark:hover:border-[#33333a]! hover:bg-surface-sunken! dark:hover:bg-[#141417]! hover:text-fg! dark:hover:text-white! active:scale-[0.97] transition-[background-color,border-color,color,scale]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-line"

// On the pill's top right corner, sticking out: shown on hover or keyboard focus, always where there's no hover (touch).
const HIDE_CLASSES =
  "absolute! -top-4 -right-4 h-5! w-5! border-line! dark:border-[#26262c]! bg-surface-sunken! dark:bg-[#0c0c0e]! text-fg-muted! dark:text-[#8b8b94]! opacity-0 transition-[opacity,color,background-color]! duration-150 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-2! hover:text-fg! dark:hover:bg-[#18181b]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-line [@media(hover:none)]:opacity-100 [&_svg]:size-3"

/**
 * "Ask Alvy" in the bottom right corner of every dashboard page but Alvy's own, which already has its question
 * box; it opens Alvy's side panel, about what's on screen.
 */
export const AlvyLauncher = () => {
  const t = useTranslations("alvyLauncher")
  const pathname = usePathname()
  const onAlvyPage = pathname === ALVY_HREF
  const focus = useAlvyFocusValue()
  const page = useAlvyPage()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  // Hidden with its X on this page only: it's back on the next page, and after a reload (kept in memory, nowhere else).
  const [hidden, setHidden] = useState(false)
  const [hiddenPath, setHiddenPath] = useState(pathname)
  if (hiddenPath !== pathname) {
    setHiddenPath(pathname)
    setHidden(false)
  }

  if (onAlvyPage) {
    return null
  }

  return (
    <>
      {!open && !hidden && (
        <div className="group fixed right-6 bottom-6 z-30">
          <Button pill variant="secondary" aria-expanded={false} onClick={() => setOpen(true)} className={PILL_CLASSES}>
            <AlvyOrb size={30} state="still" />
            <span>{t.rich("ask", { alvy: (chunks: ReactNode) => <span className="font-semibold text-accent-fg">{chunks}</span> })}</span>
          </Button>
          <Button pill square variant="secondary" size="sm" icon={X} aria-label={t("hide")} title={t("hide")} onClick={() => setHidden(true)} className={HIDE_CLASSES} />
        </div>
      )}
      <AlvySidePanel open={open} onClose={close} focus={focus} page={page} />
    </>
  )
}
