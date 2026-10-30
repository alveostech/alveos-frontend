import { ButtonHTMLAttributes, ReactNode } from "react"
import { LucideIcon, Loader2 } from "lucide-react"

// accent / surface / outline / ink are dark-only for now: they're drawn for the home dashboard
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
    "border-black/8 bg-white text-black hover:bg-black/5 active:bg-black/10 dark:border-white/[.145] dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10",
  danger:
    "border-red-600 bg-red-600 text-white hover:bg-red-700 active:bg-red-800 dark:border-red-500 dark:bg-red-500 dark:hover:bg-red-600",
  ghost:
    "border-transparent bg-transparent text-black hover:bg-black/5 active:bg-black/10 dark:text-zinc-50 dark:hover:bg-white/10",
  accent: "border-[#f6e04a] bg-[#f6e04a] text-[#18181b] hover:bg-[#f3df3c] active:bg-[#e8d232]",
  surface: "border-[#333333] bg-[#232327] text-[#e4e4e7] hover:bg-[#2a2a2e] active:bg-[#2a2a2e]",
  outline: "border-[#333333] bg-transparent text-[#d4d4d8] hover:bg-[#2a2a2e] active:bg-[#2a2a2e]",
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
      disabled={disabled || loading}
      className={`relative inline-flex items-center justify-center ${pill ? "rounded-full" : "rounded-lg"} border font-medium transition-colors duration-150 ease-in-out disabled:cursor-not-allowed disabled:border-black/8 disabled:bg-black/5 disabled:text-zinc-400 dark:disabled:border-white/8 dark:disabled:bg-white/5 dark:disabled:text-zinc-600 ${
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
