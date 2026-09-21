import { TextareaHTMLAttributes, ReactNode, useState } from "react"
import { FieldChrome } from "./FieldChrome"

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  resizable?: boolean
  omitRequiredStar?: boolean
}

export const Textarea = ({
  label,
  description,
  caption,
  error,
  resizable = true,
  required,
  omitRequiredStar,
  id,
  className,
  disabled,
  readOnly,
  maxLength,
  onChange,
  defaultValue,
  value,
  rows = 5,
  ...props
}: TextareaProps) => {
  const hasError = !!error
  const [length, setLength] = useState(
    typeof value === "string" ? value.length : typeof defaultValue === "string" ? defaultValue.length : 0,
  )

  return (
    <FieldChrome
      id={id}
      label={label}
      description={description}
      caption={caption}
      error={error}
      required={required}
      omitRequiredStar={omitRequiredStar}
    >
      <textarea
        id={id}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        maxLength={maxLength}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          if (maxLength !== undefined) {
            setLength(e.target.value.length)
          }
          onChange?.(e)
        }}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:bg-black/5 dark:bg-black dark:placeholder:text-zinc-600 dark:disabled:bg-white/5 ${
          resizable ? "resize-y" : "resize-none"
        } ${
          hasError
            ? "border-red-400 hover:border-red-500 focus:border-red-600 dark:border-red-800 dark:hover:border-red-700 dark:focus:border-red-500"
            : "border-black/8 hover:border-black/20 focus:border-black dark:border-white/[.145] dark:hover:border-white/30 dark:focus:border-zinc-50"
        } ${className ?? ""}`}
        {...props}
      />
      {maxLength !== undefined && (
        <p className="self-end text-xs text-zinc-400 dark:text-zinc-600">
          {length}/{maxLength}
        </p>
      )}
    </FieldChrome>
  )
}
