import { InputHTMLAttributes, ReactNode } from "react"
import { Check } from "lucide-react"

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode
  caption?: ReactNode
  error?: boolean | ReactNode
}

export const Checkbox = ({
  label,
  caption,
  error,
  id,
  className,
  disabled,
  ...props
}: CheckboxProps) => {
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
            type="checkbox"
            id={id}
            disabled={disabled}
            className={`peer absolute inset-0 size-4 cursor-pointer appearance-none rounded-sm border bg-white disabled:cursor-not-allowed dark:bg-black ${
              hasError
                ? "border-red-400 dark:border-red-800"
                : "border-black/20 dark:border-white/30"
            } checked:border-black checked:bg-black dark:checked:border-zinc-50 dark:checked:bg-zinc-50 ${
              className ?? ""
            }`}
            {...props}
          />
          <Check
            size={12}
            strokeWidth={3}
            className="pointer-events-none relative hidden text-white peer-checked:block dark:text-black"
          />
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
