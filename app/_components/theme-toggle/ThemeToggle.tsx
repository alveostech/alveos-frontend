"use client"

import type { CSSProperties } from "react"
import { useTranslations } from "next-intl"

type ThemeMode = "light" | "dark"

// A four-pointed sparkle centred on (x, y), its points `s` away from the centre.
const sparkle = (x: number, y: number, s: number) =>
  `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`

// The stars beside the moon, on the track's left half (the knob sits on the right in dark mode).
const STARS = [
  { d: sparkle(9, 8, 2.6) },
  { d: sparkle(15.5, 15.5, 1.9) },
  { d: sparkle(5.5, 16.5, 1.3) },
  { d: sparkle(17, 6, 1.1) },
]

// The sun's eight rays, around the knob's centre.
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4
  return {
    x1: 20 + Math.cos(angle) * 11.5,
    y1: 20 + Math.sin(angle) * 11.5,
    x2: 20 + Math.cos(angle) * 15.5,
    y2: 20 + Math.sin(angle) * 15.5,
  }
})

/**
 * The illustrated light/dark switch, without a role: for a row that is itself the control,
 * e.g. a `menuitemcheckbox`. Its motion lives in `globals.css` (`.theme-toggle`).
 */
export const ThemeToggleIndicator = ({ dark }: { dark: boolean }) => {
  const mode: ThemeMode = dark ? "dark" : "light"

  return (
    <span aria-hidden data-mode={mode} className="theme-toggle relative block h-6 w-11 shrink-0 rounded-full">
      <svg viewBox="0 0 44 24" className="absolute inset-0 size-full">
        {STARS.map((star, i) => (
          <g key={i} className="theme-toggle-star" style={{ "--i": i } as CSSProperties}>
            <path d={star.d} className="theme-toggle-twinkle" />
          </g>
        ))}
      </svg>

      <span className="theme-toggle-knob absolute top-0.5 left-0.5 size-5 overflow-hidden rounded-full">
        <svg viewBox="0 0 40 40" className="size-full">
          <g className="theme-toggle-rays">
            {RAYS.map((ray, i) => (
              <line key={i} {...ray} />
            ))}
          </g>
          <circle cx="20" cy="20" r="7.5" className="theme-toggle-sun" />
          <g className="theme-toggle-moon">
            {/* As wide as the sun's disc, i.e. the whole knob. */}
            <circle cx="20" cy="20" r="20" className="theme-toggle-moon-face" />
            <circle cx="27.1" cy="10.7" r="4.3" className="theme-toggle-crater" />
            <circle cx="12.1" cy="22.1" r="6.4" className="theme-toggle-crater" />
            <circle cx="27.9" cy="28.6" r="4.5" className="theme-toggle-crater" />
          </g>
        </svg>
      </span>
    </span>
  )
}

type ThemeToggleProps = {
  dark: boolean
  onChange: (dark: boolean) => void
  /** Names the switch; defaults to "Dark mode". */
  label?: string
}

/** A standalone light/dark switch: sun on the left, moon and stars on the right. */
export const ThemeToggle = ({ dark, onChange, label }: ThemeToggleProps) => {
  const t = useTranslations("themeToggle")

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label ?? t("label")}
      onClick={() => onChange(!dark)}
      className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-50"
    >
      <ThemeToggleIndicator dark={dark} />
    </button>
  )
}
