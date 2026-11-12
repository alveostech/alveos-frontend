"use client"

import Link from "next/link"
import { RotateCw, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

type ErrorScreenProps = {
  icon: LucideIcon
  title: string
  description: string
  /** Shows "Try again"; without it there's only the way back. */
  onRetry?: () => void
  /**
   * Outside the dashboard there's no themed root around the screen: it brings its own, always light on
   * the cream ground, like the signed-out screens.
   */
  standalone?: boolean
}

/** A whole page that couldn't be shown (it broke, or it doesn't exist): what happened, and the ways out. */
export const ErrorScreen = ({ icon: Icon, title, description, onRetry, standalone = false }: ErrorScreenProps) => {
  const t = useTranslations("errorScreen")

  const content = (
    <main className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-xl border border-black/8 bg-white dark:border-white/10 dark:bg-white/[.06]">
          <Icon aria-hidden className="size-5 text-zinc-600 dark:text-zinc-300" />
        </span>
        <h1 className="text-page-title font-medium tracking-[-0.02em] text-black dark:text-zinc-50">{title}</h1>
        <p className="max-w-md text-sm text-balance text-zinc-600 dark:text-zinc-400">{description}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {onRetry && (
          <Button variant="ink" icon={RotateCw} onClick={onRetry}>
            {t("retry")}
          </Button>
        )}
        <Link
          href="/dashboard"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-black/8 bg-white px-3.5 text-sm font-medium text-black transition-colors duration-150 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-line dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
        >
          {t("backToDashboard")}
        </Link>
      </div>
    </main>
  )

  if (!standalone) {
    return content
  }

  return (
    <div data-theme="light" className="dashboard-theme flex min-h-dvh flex-1 bg-(image:--ground-cream) font-sans">
      {content}
    </div>
  )
}
