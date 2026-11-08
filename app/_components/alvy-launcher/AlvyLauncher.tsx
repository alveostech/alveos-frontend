"use client"

import { useCallback, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { Button } from "@/app/_components/button/Button"
import { ALVY_HREF } from "@/app/dashboard/_sidebar/alvyHref"
import { useAlvyFocusValue } from "./alvy-focus"
import { AlvySidePanel } from "./AlvySidePanel"
import { useAlvyPage } from "./use-alvy-page"

// A pill on `Button`, which brings its own classes: the sidebar card's colours, the orb at the left end.
const PILL_CLASSES =
  "fixed! right-6 bottom-6 z-30 h-10! border-[#26262c]! bg-[#0c0c0e]! pr-4! pl-1.5! text-[13.5px]! text-[#e4e4e7]! shadow-[0_10px_30px_-8px_rgba(0,0,0,.8)] hover:border-[#33333a]! hover:bg-[#141417]! hover:text-white! active:scale-[0.97] transition-[background-color,border-color,color,scale]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5d33b]"

/**
 * "Ask Alvy" in the bottom right corner of every dashboard page but Alvy's own, which already has its question
 * box; it opens Alvy's side panel, about what's on screen.
 */
export const AlvyLauncher = () => {
  const t = useTranslations("alvyLauncher")
  const onAlvyPage = usePathname() === ALVY_HREF
  const focus = useAlvyFocusValue()
  const page = useAlvyPage()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  if (onAlvyPage) {
    return null
  }

  return (
    <>
      {!open && (
        <Button pill variant="secondary" aria-expanded={false} onClick={() => setOpen(true)} className={PILL_CLASSES}>
          <AlvyOrb size={30} state="still" />
          <span>{t.rich("ask", { alvy: (chunks: ReactNode) => <span className="font-semibold text-[#f5d33b]">{chunks}</span> })}</span>
        </Button>
      )}
      <AlvySidePanel open={open} onClose={close} focus={focus} page={page} />
    </>
  )
}
