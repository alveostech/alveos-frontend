import type { ComponentProps } from "react"
import { Input } from "./Input"

type DateInputProps = Omit<ComponentProps<typeof Input>, "type" | "value" | "onChange"> & {
  /** Local calendar date, YYYY-MM-DD; empty for none. */
  value: string
  onChange: (value: string) => void
  /** Earliest date that can be picked, YYYY-MM-DD. */
  min?: string
  max?: string
}

/** Picks a calendar date with the browser's native picker, in the field's usual chrome. */
export const DateInput = ({ value, onChange, className, ...props }: DateInputProps) => (
  <Input
    type="date"
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className={`dark:scheme-dark ${className ?? ""}`}
    {...props}
  />
)
