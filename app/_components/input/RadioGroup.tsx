import { ReactNode } from "react"
import { Radio } from "./Radio"

export type RadioGroupItem = {
  value: string
  label?: ReactNode
  caption?: ReactNode
  disabled?: boolean
}

type RadioGroupProps = {
  name: string
  items: RadioGroupItem[]
  value?: string
  onChange?: (value: string) => void
  label?: ReactNode
  disabled?: boolean
  error?: boolean | ReactNode
}

export const RadioGroup = ({
  name,
  items,
  value,
  onChange,
  label,
  disabled,
  error,
}: RadioGroupProps) => {
  const hasError = !!error
  const errorContent = typeof error === "boolean" ? undefined : error

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <span className={`text-sm font-medium ${hasError ? "text-red-600 dark:text-red-400" : "text-black dark:text-zinc-50"}`}>
          {label}
        </span>
      )}
      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <Radio
            key={item.value}
            name={name}
            id={`${name}-${item.value}`}
            value={item.value}
            checked={value === item.value}
            onChange={() => onChange?.(item.value)}
            disabled={disabled || item.disabled}
            label={item.label}
            caption={item.caption}
            error={error}
          />
        ))}
      </div>
      {errorContent && <p className="text-xs text-red-600 dark:text-red-400">{errorContent}</p>}
    </div>
  )
}
