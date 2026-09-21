import { InputHTMLAttributes, ReactNode } from "react"
import { FieldChrome } from "./FieldChrome"

export type InputSize = "sm" | "md" | "lg"

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  size?: InputSize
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
          className={`w-full rounded-lg border bg-white px-3 outline-none transition-colors duration-150 placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:bg-black/5 dark:bg-black dark:placeholder:text-zinc-600 dark:disabled:bg-white/5 ${
            SIZE_CLASSES[size]
          } ${prepend ? "pl-9" : ""} ${append ? "pr-9" : ""} ${
            hasError
              ? "border-red-400 hover:border-red-500 focus:border-red-600 dark:border-red-800 dark:hover:border-red-700 dark:focus:border-red-500"
              : "border-black/8 hover:border-black/20 focus:border-black dark:border-white/[.145] dark:hover:border-white/30 dark:focus:border-zinc-50"
          } ${className ?? ""}`}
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
