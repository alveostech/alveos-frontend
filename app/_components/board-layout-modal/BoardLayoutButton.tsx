"use client"

import { useState, type ComponentProps } from "react"
import { Columns3 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { BoardLayoutModal } from "./BoardLayoutModal"

/** "Layout", opening the dialog that shows, hides and orders a board's columns. */
export const BoardLayoutButton = (props: Omit<ComponentProps<typeof BoardLayoutModal>, "open" | "onClose">) => {
  const t = useTranslations("boardLayoutModal")
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="secondary" size="sm" icon={Columns3} onClick={() => setOpen(true)}>
        {t("trigger")}
      </Button>
      <BoardLayoutModal {...props} open={open} onClose={() => setOpen(false)} />
    </>
  )
}
