"use client"

import { CircleAlert, RotateCw } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

type LoadErrorProps = {
  /** What couldn't be loaded, e.g. `t("loadError")`. */
  message: string
  /** Loads again just this block; without it there's only the message. */
  onRetry?: () => void
  className?: string
}

/** Takes the place of a list, table or panel that failed to load: says so, and offers to try again in place. */
export const LoadError = ({ message, onRetry, className = "" }: LoadErrorProps) => {
  const t = useTranslations("loadError")

  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 ${className}`}
    >
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">{message}</p>
      {onRetry && (
        <Button size="sm" variant="secondary" icon={RotateCw} onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
    </div>
  )
}
