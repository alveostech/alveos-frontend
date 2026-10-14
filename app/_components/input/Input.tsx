import { InputHTMLAttributes, ReactNode } from "react"
import { FieldChrome, fieldSurfaceClasses, type FieldVariant } from "./FieldChrome"

export type InputSize = "sm" | "md" | "lg"

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  size?: InputSize
  variant?: FieldVariant
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  prepend?: ReactNode
  append?: ReactNode
  omitRequiredStar?: boolean
}

const SIZE_CLASSES: Record<InputSize, string> = {
  sm: "h-8 text-sm",
  md: "h-9 text-sm",
  lg: "h-11 text-base",
}

export const Input = ({
  size = "md",
  variant = "default",
  label,
  description,
  caption,
  error,
  prepend,
  append,
  required,
  omitRequiredStar,
  id,
  className,
  disabled,
  readOnly,
  ...props
}: InputProps) => {
  const hasError = !!error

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
      <div className={`relative ${disabled ? "opacity-70" : ""}`}>
        {prepend && (
          <div className="absolute inset-y-0 left-3 flex items-center text-zinc-400 dark:text-zinc-600">
            {prepend}
          </div>
        )}
        <input
          id={id}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          className={`w-full rounded-lg border outline-none transition-colors duration-150 placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:bg-black/5 dark:placeholder:text-zinc-600 dark:disabled:bg-white/5 ${
            SIZE_CLASSES[size]
          } ${variant === "inline" ? "px-2" : "px-3"} ${prepend ? "pl-9" : ""} ${append ? "pr-9" : ""} ${fieldSurfaceClasses(
            variant,
            hasError,
          )} ${className ?? ""}`}
          {...props}
        />
        {append && (
          <div className="absolute inset-y-0 right-3 flex items-center text-zinc-400 dark:text-zinc-600">
            {append}
          </div>
        )}
      </div>
    </FieldChrome>
  )
}
