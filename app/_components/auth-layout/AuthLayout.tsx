"use client"

import type { ReactNode } from "react"
import { BookOpen, Inbox, Plug, type LucideIcon } from "lucide-react"
import { useTranslations, type Messages } from "next-intl"
import { HoneycombTexture } from "@/app/_components/honeycomb-texture/HoneycombTexture"
import { LocaleSwitcher } from "@/app/_components/locale-switcher/LocaleSwitcher"
import { Logo, LogoMark } from "@/app/_components/logo/Logo"

type AuthLayoutProps = {
  title: string
  description?: ReactNode
  /** The form; none for a message-only screen (e.g. an expired link). */
  children?: ReactNode
  /** Under the form — e.g. "No account? Sign up". */
  footer?: ReactNode
}

type ValuePointKey = keyof Messages["authLayout"]["points"]
const VALUE_POINTS: { key: ValuePointKey, icon: LucideIcon }[] = [
  { key: "tickets", icon: Inbox },
  { key: "knowledge", icon: BookOpen },
  { key: "clients", icon: Plug },
]

// The light theme's honeycomb, as on Alvy's page: full at the top right, fading towards the bottom left.
const HONEYCOMB_STROKE = "rgba(217,185,42,.3)"
const HONEYCOMB_MASK = "radial-gradient(ellipse 80% 70% at 80% 20%, #000 0%, transparent 75%)"

/**
 * The page shell of every signed-out screen (login, signup, password reset): the form on the
 * left, and from `lg` up a brand card on the right. Always light, on the dashboard's cream ground:
 * the light dashboard theme gives it the same tokens.
 */
export const AuthLayout = ({ title, description, children, footer }: AuthLayoutProps) => {
  const t = useTranslations("authLayout")

  return (
    <div data-theme="light" className="dashboard-theme flex min-h-dvh bg-(image:--ground-cream) text-fg">
      <div className="flex w-full flex-col px-6 py-8 sm:px-12 lg:w-120 lg:shrink-0 xl:w-136">
        <Logo />

        {/* The form in a white panel, like the dashboard's cards on the same ground. */}
        <main className="flex flex-1 flex-col justify-center py-10">
          <div className="mx-auto w-full max-w-md rounded-[22px] bg-surface px-6 py-8 shadow-(--shadow-card) sm:px-8">
            <h1 className="text-page-title font-semibold tracking-tight">{title}</h1>
            {description && <p className="mt-2 text-sm text-fg-muted">{description}</p>}
            {children && <div className="mt-8">{children}</div>}
            {footer && <div className="mt-8 border-t border-(--hairline) pt-6 text-center text-sm text-fg-muted">{footer}</div>}
          </div>
        </main>

        <div className="mx-auto w-full max-w-md">
          <div className="max-w-48">
            <LocaleSwitcher variant="select" id="auth-language" />
          </div>
        </div>
      </div>

      <aside className="relative isolate m-3 hidden flex-1 overflow-hidden rounded-3xl bg-linear-to-br from-[#fbf8ef] to-[#f3f1ea] shadow-(--shadow-card) lg:flex">
        <HoneycombTexture stroke={HONEYCOMB_STROKE} mask={HONEYCOMB_MASK} />
        <div className="m-auto flex max-w-md flex-col gap-8 px-12">
          <LogoMark className="size-14" />
          <p className="text-3xl leading-tight font-semibold tracking-tight">{t("tagline")}</p>
          <ul className="flex flex-col gap-3">
            {VALUE_POINTS.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-center gap-3 rounded-[14px] bg-surface px-4 py-3 text-sm text-fg-soft shadow-(--shadow-control)">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/15">
                  <Icon aria-hidden className="size-4 text-accent-fg" strokeWidth={1.8} />
                </span>
                {t(`points.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}
