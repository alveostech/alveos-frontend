"use client"

import type { ReactNode } from "react"
import { Check } from "lucide-react"
import { useTranslations, type Messages } from "next-intl"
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
const VALUE_POINTS: ValuePointKey[] = ["tickets", "knowledge", "clients"]

// Pointy-top hexagons like the logo's, tiled into the brand panel's background
const HEX_RADIUS = 20
const HEX_WIDTH = Math.sqrt(3) * HEX_RADIUS
const TILE_HEIGHT = 3 * HEX_RADIUS

const hexPath = (cx: number, cy: number) => {
  const r = HEX_RADIUS
  const half = HEX_WIDTH / 2
  return `M${cx} ${cy - r}L${cx + half} ${cy - r / 2}L${cx + half} ${cy + r / 2}L${cx} ${cy + r}L${cx - half} ${cy + r / 2}L${cx - half} ${cy - r / 2}Z`
}

// One tile of the grid: its cut-off cells are completed by the neighbouring tiles
const TILE_CELLS = [
  hexPath(HEX_WIDTH / 2, 0),
  hexPath(HEX_WIDTH / 2, TILE_HEIGHT),
  hexPath(0, TILE_HEIGHT / 2),
  hexPath(HEX_WIDTH, TILE_HEIGHT / 2),
]

const Honeycomb = () => (
  <svg aria-hidden="true" className="absolute inset-0 size-full">
    <defs>
      <pattern id="auth-honeycomb" width={HEX_WIDTH} height={TILE_HEIGHT} patternUnits="userSpaceOnUse">
        {TILE_CELLS.map((d) => (
          <path key={d} d={d} fill="none" stroke="#EFC71C" strokeOpacity="0.14" strokeWidth="1" />
        ))}
      </pattern>
      <radialGradient id="auth-honeycomb-fade" cx="70%" cy="20%" r="90%">
        <stop offset="0" stopColor="white" />
        <stop offset="1" stopColor="white" stopOpacity="0" />
      </radialGradient>
      <mask id="auth-honeycomb-mask">
        <rect width="100%" height="100%" fill="url(#auth-honeycomb-fade)" />
      </mask>
    </defs>
    <rect width="100%" height="100%" fill="url(#auth-honeycomb)" mask="url(#auth-honeycomb-mask)" />
  </svg>
)

/**
 * The page shell of every signed-out screen (login, signup, password reset): the form on the
 * left, and from `lg` up a brand panel on the right.
 */
export const AuthLayout = ({ title, description, children, footer }: AuthLayoutProps) => {
  const t = useTranslations("authLayout")

  return (
    <div className="flex min-h-dvh bg-white text-black dark:bg-black dark:text-zinc-50">
      <div className="flex w-full flex-col px-6 py-8 sm:px-12 lg:w-120 lg:shrink-0 xl:w-136">
        <Logo />

        <main className="flex flex-1 flex-col justify-center py-12">
          <div className="mx-auto w-full max-w-sm">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {description && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>}
            {children && <div className="mt-8">{children}</div>}
            {footer && <div className="mt-8 text-center text-sm text-zinc-600 dark:text-zinc-400">{footer}</div>}
          </div>
        </main>

        <div className="mx-auto w-full max-w-sm">
          <div className="max-w-48">
            <LocaleSwitcher variant="select" id="auth-language" />
          </div>
        </div>
      </div>

      <aside className="relative hidden flex-1 overflow-hidden bg-zinc-950 text-zinc-50 lg:flex">
        <Honeycomb />
        <div className="relative m-auto flex max-w-md flex-col gap-8 px-12">
          <LogoMark className="size-14" />
          <p className="text-3xl leading-tight font-semibold tracking-tight">{t("tagline")}</p>
          <ul className="flex flex-col gap-4">
            {VALUE_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-zinc-300">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#EFC71C]/15">
                  <Check size={12} className="text-accent-fg" aria-hidden="true" />
                </span>
                {t(`points.${point}`)}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}
