import { InputHTMLAttributes, ReactNode } from "react"

type ToggleProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode
  caption?: ReactNode
  error?: boolean | ReactNode
  offLabel?: string
  onLabel?: string
}

export const Toggle = ({
  label,
  caption,
  error,
  offLabel,
  onLabel,
  id,
  className,
  disabled,
  ...props
}: ToggleProps) => {
  const hasError = !!error
  const errorContent = typeof error === "boolean" ? undefined : error
  const captionContent = errorContent ?? caption

  // Two-state variant: both wordings stay visible inside the track and the
  // sliding thumb marks the active one. The control is still one checkbox — the
  // labels only replace the plain knob, they don't change what it submits.
  if (offLabel && onLabel) {
    return (
      <div className={`flex flex-col gap-1 ${disabled ? "opacity-70" : ""}`}>
        {label && (
          <label
            htmlFor={id}
            className={`text-sm font-medium ${hasError ? "text-red-600 dark:text-red-400" : "text-black dark:text-zinc-50"}`}
          >
            {label}
          </label>
        )}
        {/* The two wordings are direct siblings of the input, not nested in a
            wrapper: `peer-checked:` only reaches following siblings, so the
            active/inactive colours would never flip from inside a container. */}
        <span className="relative inline-grid w-fit shrink-0 grid-cols-2 items-center rounded-full p-1">
          <input
            type="checkbox"
            role="switch"
            id={id}
            disabled={disabled}
            aria-label={`${offLabel} / ${onLabel}`}
            className={`peer absolute inset-0 size-full cursor-pointer appearance-none rounded-full border bg-black/8 disabled:cursor-not-allowed dark:bg-white/10 ${
              hasError
                ? "border-red-400 dark:border-red-800"
                : "border-black/8 dark:border-white/[.145]"
            } ${className ?? ""}`}
            {...props}
          />
          <span className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm transition-transform duration-150 ease-in-out peer-checked:translate-x-full dark:bg-zinc-50" />
          <span className="pointer-events-none relative px-3 py-1 text-center text-xs font-medium text-black peer-checked:text-zinc-500 dark:peer-checked:text-zinc-400">
            {offLabel}
          </span>
          <span className="pointer-events-none relative px-3 py-1 text-center text-xs font-medium text-zinc-500 peer-checked:text-black dark:text-zinc-400 dark:peer-checked:text-black">
            {onLabel}
          </span>
        </span>
        {captionContent && (
          <p className={`text-xs ${hasError ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
            {captionContent}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-1 ${disabled ? "opacity-70" : ""}`}>
      <label
        htmlFor={id}
        className={`inline-flex items-center gap-2 ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
          <input
            type="checkbox"
            role="switch"
            id={id}
            disabled={disabled}
            className={`peer absolute inset-0 size-full cursor-pointer appearance-none rounded-full border transition-colors duration-150 ease-in-out disabled:cursor-not-allowed ${
              hasError
                ? "border-red-400 dark:border-red-800"
                : "border-transparent"
            } bg-black/15 checked:bg-black dark:bg-white/25 dark:checked:bg-zinc-50 ${
              className ?? ""
            }`}
            {...props}
          />
          <span className="pointer-events-none relative left-0.5 size-4 rounded-full bg-white transition-transform duration-150 ease-in-out peer-checked:translate-x-4 dark:bg-black" />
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
