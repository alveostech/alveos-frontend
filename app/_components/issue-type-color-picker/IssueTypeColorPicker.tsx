"use client"

import { useTranslations } from "next-intl"
import { ISSUE_TYPE_COLORS } from "@/app/_lib/issues/use-department-issue-types"
import type { IssueTypeColor } from "@/app/_lib/issues/types"

/** An issue type's colour as a solid swatch, e.g. beside its name in a list. */
export const ISSUE_TYPE_SWATCH_CLASSES: Record<IssueTypeColor, string> = {
  ZINC: "bg-zinc-400",
  RED: "bg-red-400",
  ORANGE: "bg-orange-400",
  AMBER: "bg-amber-400",
  GREEN: "bg-green-400",
  CYAN: "bg-cyan-400",
  BLUE: "bg-blue-400",
  VIOLET: "bg-violet-400",
}

type IssueTypeColorPickerProps = {
  /** Groups the radios; must be unique on the page. */
  name: string
  value: IssueTypeColor
  onChange: (color: IssueTypeColor) => void
  /** Falls back to the translated "Badge colour". */
  label?: string
  disabled?: boolean
}

/** Picks an issue type's badge colour — a radio group, so arrow keys move between swatches. */
export const IssueTypeColorPicker = ({ name, value, onChange, label, disabled = false }: IssueTypeColorPickerProps) => {
  const t = useTranslations("issueTypeColorPicker")

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-black dark:text-zinc-50">{label ?? t("label")}</legend>
      <div className="flex flex-wrap gap-1.5">
        {ISSUE_TYPE_COLORS.map((color) => (
          <label key={color} title={t(`colors.${color}`)} className="cursor-pointer has-disabled:cursor-not-allowed">
            <input
              type="radio"
              name={name}
              value={color}
              checked={value === color}
              onChange={() => onChange(color)}
              className="peer sr-only"
            />
            <span className="sr-only">{t(`colors.${color}`)}</span>
            <span
              aria-hidden="true"
              className={`block size-7 rounded-lg ring-offset-2 ring-offset-white peer-checked:ring-2 peer-checked:ring-black peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-black peer-disabled:opacity-50 dark:ring-offset-black dark:peer-checked:ring-zinc-50 dark:peer-focus-visible:outline-zinc-50 ${ISSUE_TYPE_SWATCH_CLASSES[color]}`}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
