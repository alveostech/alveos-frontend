import { InputHTMLAttributes, ReactNode } from "react"

type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode
  caption?: ReactNode
  error?: boolean | ReactNode
}

export const Radio = ({
  label,
  caption,
  error,
  id,
  className,
  disabled,
  ...props
}: RadioProps) => {
  const hasError = !!error
  const errorContent = typeof error === "boolean" ? undefined : error
  const captionContent = errorContent ?? caption

  return (
    <div className={`flex flex-col gap-1 ${disabled ? "opacity-70" : ""}`}>
      <label
        htmlFor={id}
        className={`inline-flex items-center gap-2 ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className="relative inline-flex size-4 shrink-0 items-center justify-center">
          <input
            type="radio"
            id={id}
            disabled={disabled}
            className={`peer absolute inset-0 size-4 cursor-pointer appearance-none rounded-full border bg-white disabled:cursor-not-allowed dark:bg-black ${
              hasError
                ? "border-red-400 dark:border-red-800"
                : "border-black/20 dark:border-white/30"
            } checked:border-black dark:checked:border-zinc-50 ${className ?? ""}`}
            {...props}
          />
          <span className="pointer-events-none absolute hidden size-2 rounded-full bg-black peer-checked:block dark:bg-zinc-50" />
        </span>
        {label && <span className="text-sm text-black dark:text-zinc-50">{label}</span>}
      </label>
      {captionContent && (
        <p className={`text-xs ${hasError ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
          {captionContent}
        </p>
      )}
    </div>
  )
}
