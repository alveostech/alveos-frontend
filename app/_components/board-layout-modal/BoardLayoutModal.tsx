"use client"

import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Switch } from "@/app/_components/input/Switch"

export type BoardLayoutColumn = {
  id: string
  title: string
  /** Issues in this column, shown or not. */
  count: number
}

type BoardLayoutModalProps = {
  open: boolean
  onClose: () => void
  /** Board name, e.g. "All issues". */
  boardName: string
  /** Every column, in the board's order. */
  columns: BoardLayoutColumn[]
  hidden: string[]
  onChange: (order: string[], hidden: string[]) => void
  onReset: () => void
}

/** Which columns a board shows, and in what order. Changes apply at once. */
export const BoardLayoutModal = ({ open, onClose, boardName, columns, hidden, onChange, onReset }: BoardLayoutModalProps) => {
  const t = useTranslations("boardLayoutModal")
  const order = columns.map((column) => column.id)
  const visibleCount = columns.filter((column) => !hidden.includes(column.id)).length

  const move = (index: number, offset: number) => {
    const next = [...order]
    const [column] = next.splice(index, 1)
    next.splice(index + offset, 0, column)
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
        {columns.map((column, index) => {
          const shown = !hidden.includes(column.id)
          return (
            <li key={column.id} className="flex items-center gap-2 py-2.5">
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={ArrowUp}
                  className="size-6!"
                  disabled={index === 0}
                  aria-label={t("moveUp", { lane: column.title })}
                  onClick={() => move(index, -1)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={ArrowDown}
                  className="size-6!"
                  disabled={index === columns.length - 1}
                  aria-label={t("moveDown", { lane: column.title })}
                  onClick={() => move(index, 1)}
                />
              </div>
              <div className="min-w-0 flex-1">
                <Switch
                  checked={shown}
                  // Keep at least one column: an empty board would look broken.
                  disabled={shown && visibleCount <= 1}
                  label={t("laneLabel", { lane: column.title, count: column.count })}
                  onChange={(checked) =>
                    onChange(order, checked ? hidden.filter((id) => id !== column.id) : [...hidden, column.id])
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
