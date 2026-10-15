"use client"

import { useId } from "react"
import {
  DIALOG_BACKDROP_CLASSES,
  DIALOG_PANEL_CLASSES,
  DialogChrome,
  type DialogChromeProps,
} from "./DialogChrome"
import { useDialog } from "./use-dialog"

export type DrawerSize = "md" | "lg"

// Full width on small screens, where half a viewport is too narrow to edit in.
const SIZE_CLASSES: Record<DrawerSize, string> = {
  md: "w-full md:w-3/4 lg:w-1/2",
  lg: "w-full lg:w-2/3",
}

type DrawerProps = DialogChromeProps & {
  open: boolean
  onClose: () => void
  size?: DrawerSize
  /** Extra classes for the panel, e.g. to recolour one drawer. */
  className?: string
}

export const Drawer = ({
  open,
  onClose,
  size = "md",
  className,
  ...chrome
}: DrawerProps) => {
  const titleId = useId()
  const { ref, ...handlers } = useDialog(open, onClose)

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...handlers}
      className={`fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none max-w-none border-l ${SIZE_CLASSES[size]} ${DIALOG_PANEL_CLASSES} ${DIALOG_BACKDROP_CLASSES} translate-x-full transition-[translate,display,overlay] transition-discrete duration-300 ease-out open:translate-x-0 starting:open:translate-x-full ${className ?? ""}`}
    >
      <DialogChrome titleId={titleId} onClose={onClose} {...chrome} />
    </dialog>
  )
}
