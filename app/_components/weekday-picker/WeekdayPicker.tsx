"use client"

import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

/** ISO weekday: 1 is Monday, 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7]

type WeekdayPickerProps = {
  value: Weekday[]
  onChange: (value: Weekday[]) => void
  /** The day shown first, e.g. the organisation's week start. Default Monday. */
  firstDay?: Weekday
  /** Names the group for screen readers; falls back to the translated "Working days". */
  label?: string
}

/** Picks several days of the week, one toggle button per day, e.g. working days. */
export const WeekdayPicker = ({ value, onChange, firstDay = 1, label }: WeekdayPickerProps) => {
  const t = useTranslations("weekdayPicker")
  const format = useFormatter()
  const days = [...WEEKDAYS.slice(firstDay - 1), ...WEEKDAYS.slice(0, firstDay - 1)]

  const toggle = (day: Weekday) =>
    onChange(value.includes(day) ? value.filter((picked) => picked !== day) : [...value, day].sort((a, b) => a - b))

  return (
    <div role="group" aria-label={label ?? t("label")} className="flex flex-wrap gap-1">
      {days.map((day) => {
        // 1 January 2024 is a Monday, so day N of that month is ISO weekday N.
        const date = new Date(2024, 0, day)
        const picked = value.includes(day)
        return (
          <Button
            key={day}
            variant={picked ? "primary" : "secondary"}
            size="sm"
            aria-pressed={picked}
            aria-label={format.dateTime(date, { weekday: "long" })}
            onClick={() => toggle(day)}
          >
            {format.dateTime(date, { weekday: "short" })}
          </Button>
        )
      })}
    </div>
  )
}
