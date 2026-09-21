import { ReactNode } from "react"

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
