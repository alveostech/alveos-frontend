import { ButtonHTMLAttributes, ReactNode } from "react"
import { LucideIcon, Loader2 } from "lucide-react"

// accent / surface / outline / ink are drawn for the dashboard; each has a light and a dark look
export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "accent" | "surface" | "outline" | "ink"
export type ButtonSize = "sm" | "md" | "lg"
export type ButtonIconPosition = "left" | "right"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  square?: boolean
  icon?: LucideIcon
  iconPosition?: ButtonIconPosition
  loading?: boolean
  /** Fully rounded ends — a pill, or a circle with `square`. */
  pill?: boolean
  children?: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border-black bg-black text-white hover:bg-zinc-800 active:bg-zinc-900 dark:border-zinc-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200",
  secondary:
    "border-black/8 bg-white text-black hover:bg-black/5 active:bg-black/10 dark:border-line dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10",
  danger:
    "border-red-600 bg-red-600 text-white hover:bg-red-700 active:bg-red-800 dark:border-red-500 dark:bg-red-500 dark:hover:bg-red-600",
  ghost:
    "border-transparent bg-transparent text-black hover:bg-black/5 active:bg-black/10 dark:text-zinc-50 dark:hover:bg-white/10",
  // On white the yellow fill alone has no edge (1.5:1), so light gives it a darker yellow border.
  accent:
    "border-[#d9b92a] bg-[#f6e04a] text-[#18181b] hover:bg-[#f3df3c] active:bg-[#e8d232] dark:border-[#f6e04a]",
  surface:
    "border-[#d4d4d8] bg-[#f4f4f5] text-[#3f3f46] hover:bg-[#e9e9ec] active:bg-[#e4e4e7] dark:border-[#333333] dark:bg-[#232327] dark:text-[#e4e4e7] dark:hover:bg-[#2a2a2e] dark:active:bg-[#2a2a2e]",
  outline:
    "border-[#d4d4d8] bg-transparent text-[#3f3f46] hover:bg-[#f4f4f5] active:bg-[#e9e9ec] dark:border-[#333333] dark:text-[#d4d4d8] dark:hover:bg-[#2a2a2e] dark:active:bg-[#2a2a2e]",
  // Near-black in both themes: on light it's the usual primary action.
  ink: "border-[#18181b] bg-[#18181b] text-white hover:bg-black active:bg-black",
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-9 px-3.5 text-sm",
  lg: "h-11 px-5 text-base",
}

const GAP_CLASSES: Record<ButtonSize, string> = {
  sm: "gap-1.5",
  md: "gap-2",
  lg: "gap-2",
}

const SQUARE_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 w-8 p-0",
  md: "h-9 w-9 p-0",
  lg: "h-11 w-11 p-0",
}

const ICON_SIZES: Record<ButtonSize, number> = {
  sm: 16,
  md: 18,
  lg: 20,
}

export const Button = ({
  variant = "primary",
  size = "md",
  square = false,
  icon: Icon,
  iconPosition = "left",
  loading = false,
  pill = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) => {
  const iconSize = ICON_SIZES[size]

  return (
    <button
      type="button"
      // Hooks for globals.css, e.g. the dashboard's light theme softens the secondary variant's ink.
      data-variant={variant}
      data-square={square || undefined}
      disabled={disabled || loading}
      // Pressed, it gives a little (not when disabled or loading); from the keyboard, focus shows as an outline.
      className={`relative inline-flex items-center justify-center ${pill ? "rounded-full" : "rounded-lg"} border font-medium transition-[color,background-color,border-color,scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black enabled:active:scale-[0.97] motion-reduce:transition-colors motion-reduce:enabled:active:scale-100 dark:focus-visible:outline-zinc-50 disabled:cursor-not-allowed disabled:border-black/8 disabled:bg-black/5 disabled:text-zinc-400 dark:disabled:border-white/8 dark:disabled:bg-white/5 dark:disabled:text-zinc-600 ${
        square ? SQUARE_SIZE_CLASSES[size] : SIZE_CLASSES[size]
      } ${VARIANT_CLASSES[variant]} ${loading ? "cursor-wait" : "cursor-pointer"} ${className ?? ""}`}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Loader2 size={iconSize} className="animate-spin" />
        </span>
      )}
      <span className={`inline-flex items-center justify-center ${GAP_CLASSES[size]} ${loading ? "invisible" : ""}`}>
        {Icon && iconPosition === "left" && <Icon size={iconSize} />}
        {!square && children}
        {Icon && iconPosition === "right" && <Icon size={iconSize} />}
      </span>
    </button>
  )
}
