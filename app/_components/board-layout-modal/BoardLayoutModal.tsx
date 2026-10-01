"use client"

import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Switch } from "@/app/_components/input/Switch"

export type BoardLayoutLane = {
  id: string
  title: string
  description: string
  /** Issues that would sit in this lane if it were shown. */
  count: number
}

type BoardLayoutModalProps = {
  open: boolean
  onClose: () => void
  /** Board name, e.g. "My work". */
  boardName: string
  /** Every lane, in the board's order. */
  lanes: BoardLayoutLane[]
  hidden: string[]
  onChange: (order: string[], hidden: string[]) => void
  onReset: () => void
}

/**
 * Which columns a board shows, and in what order. Changes apply at once;
 * column headers on the board can also be dragged to reorder.
 */
export const BoardLayoutModal = ({ open, onClose, boardName, lanes, hidden, onChange, onReset }: BoardLayoutModalProps) => {
  const t = useTranslations("boardLayoutModal")
  const order = lanes.map((lane) => lane.id)
  const visibleCount = lanes.filter((lane) => !hidden.includes(lane.id)).length

  const move = (index: number, offset: number) => {
    const next = [...order]
    const [lane] = next.splice(index, 1)
    next.splice(index + offset, 0, lane)
    onChange(next, hidden)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title", { board: boardName })}
      description={t("description")}
      footer={
        <>
          <Button variant="ghost" icon={RotateCcw} className="mr-auto" onClick={onReset}>
            {t("reset")}
          </Button>
          <Button onClick={onClose}>{t("done")}</Button>
        </>
      }
    >
      <ol className="flex flex-col divide-y divide-black/8 dark:divide-white/[.145]">
        {lanes.map((lane, index) => {
          const shown = !hidden.includes(lane.id)
          return (
            <li key={lane.id} className="flex items-center gap-2 py-2.5">
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={ArrowUp}
                  className="size-6!"
                  disabled={index === 0}
                  aria-label={t("moveUp", { lane: lane.title })}
                  onClick={() => move(index, -1)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={ArrowDown}
                  className="size-6!"
                  disabled={index === lanes.length - 1}
                  aria-label={t("moveDown", { lane: lane.title })}
                  onClick={() => move(index, 1)}
                />
              </div>
              <div className="min-w-0 flex-1">
                <Switch
                  checked={shown}
                  // Keep at least one column: an empty board would look broken.
                  disabled={shown && visibleCount <= 1}
                  label={t("laneLabel", { lane: lane.title, count: lane.count })}
                  description={lane.description}
                  onChange={(checked) =>
                    onChange(order, checked ? hidden.filter((id) => id !== lane.id) : [...hidden, lane.id])
                  }
                />
              </div>
            </li>
          )
        })}
      </ol>
    </Modal>
  )
}
