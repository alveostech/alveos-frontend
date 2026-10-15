import { ReactNode } from "react"

/** `inline` reads as plain text until hovered or focused: for values edited in place, e.g. a detail page. */
export type FieldVariant = "default" | "inline"

/**
 * Border and background of a field's control, shared by every field with a `variant`.
 * `focus` covers inputs; `aria-expanded` covers a Select whose list is open.
 */
export const fieldSurfaceClasses = (variant: FieldVariant, hasError: boolean) => {
  if (variant === "inline") {
    return hasError
      ? "border-red-400 bg-transparent dark:border-red-800"
      : "border-transparent bg-transparent hover:border-black/15 hover:bg-black/[.03] focus:border-black/30 focus:bg-black/[.03] aria-expanded:border-black/30 dark:hover:border-[#34343c] dark:hover:bg-[#18181c] dark:focus:border-[#34343c] dark:focus:bg-[#18181c] dark:aria-expanded:border-[#34343c] dark:aria-expanded:bg-[#18181c]"
  }
  return `bg-white dark:bg-black ${
    hasError
      ? "border-red-400 hover:border-red-500 focus:border-red-600 dark:border-red-800 dark:hover:border-red-700 dark:focus:border-red-500"
      : "border-black/8 hover:border-black/20 focus:border-black dark:border-white/[.145] dark:hover:border-white/30 dark:focus:border-zinc-50"
  }`
}

type FieldChromeProps = {
  id?: string
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  required?: boolean
  omitRequiredStar?: boolean
  children: ReactNode
}

export const FieldChrome = ({
  id,
  label,
  description,
  caption,
  error,
  required,
  omitRequiredStar,
  children,
}: FieldChromeProps) => {
  const hasError = !!error
  const errorContent = typeof error === "boolean" ? undefined : error
  const captionContent = errorContent ?? caption

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label
          htmlFor={id}
          className={`text-sm font-medium ${hasError ? "text-red-600 dark:text-red-400" : "text-black dark:text-zinc-50"}`}
        >
          {label}
          {required && !omitRequiredStar && " *"}
        </label>
      )}
      {description && <p className="text-xs text-zinc-500 dark:text-zinc-400">{description}</p>}
      {children}
      {captionContent && (
        <p className={`text-xs ${hasError ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
          {captionContent}
        </p>
      )}
    </div>
  )
}
