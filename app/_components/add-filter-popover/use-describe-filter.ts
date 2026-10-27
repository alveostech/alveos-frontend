"use client"

import { useFormatter, useTranslations } from "next-intl"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import { NUMERIC_DATE } from "@/i18n/config"
import type { AppliedFilter } from "./AddFilterPopover"

/** Puts an applied filter into words, e.g. "Machine model: X200 or X200 Pro". */
export const useDescribeFilter = () => {
  const t = useTranslations("addFilterPopover.applied")
  const format = useFormatter()
  const date = (key: string) => format.dateTime(fromDateKey(key), NUMERIC_DATE)

  return ({ field, operator, values }: AppliedFilter) => {
    switch (operator) {
      case "isAnyOf":
      case "isNoneOf": {
        const names = values.map((value) => field.options?.find((option) => option.id === value)?.label ?? value)
        return t(operator, {
          field: field.label,
          values: format.list(names, { type: operator === "isAnyOf" ? "disjunction" : "conjunction" }),
        })
      }
      case "contains":
        return t("contains", { field: field.label, value: values[0] })
      case "between":
        return t("between", { field: field.label, from: date(values[0]), to: date(values[1]) })
      default:
        return t(operator, { field: field.label, date: date(values[0]) })
    }
  }
}
