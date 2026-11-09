import { TextareaHTMLAttributes, ReactNode, useState } from "react"
import { FieldChrome, fieldSurfaceClasses, type FieldVariant } from "./FieldChrome"

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  variant?: FieldVariant
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  resizable?: boolean
  omitRequiredStar?: boolean
}

export const Textarea = ({
  variant = "default",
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
        className={`w-full rounded-lg border py-2 text-sm outline-none transition-colors duration-150 placeholder:text-zinc-500 disabled:cursor-not-allowed disabled:bg-black/5 dark:placeholder:text-zinc-600 dark:disabled:bg-white/5 ${
          resizable ? "resize-y" : "resize-none"
        } ${variant === "inline" ? "px-2" : "px-3"} ${fieldSurfaceClasses(variant, hasError)} ${className ?? ""}`}
        {...props}
      />
      {maxLength !== undefined && (
        <p className="self-end text-xs text-zinc-500 dark:text-zinc-600">
          {length}/{maxLength}
        </p>
      )}
    </FieldChrome>
  )
}
