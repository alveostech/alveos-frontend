"use client"

import { createContext, useContext, useState, useTransition, type ReactNode } from "react"
import { setTheme as saveTheme } from "@/app/_lib/theme/actions"
import type { Theme } from "@/app/_lib/theme/config"

type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

type ThemeRootProps = {
  /** Read from the cookie by the layout, so the first paint is already in the right theme. */
  initialTheme: Theme
  className?: string
  children: ReactNode
}

/**
 * The dashboard's themed root: `.dashboard-theme` with `data-theme`, which the `dark:` variant follows
 * (see globals.css). Switching applies at once; the cookie is saved in the background.
 */
export const ThemeRoot = ({ initialTheme, className = "", children }: ThemeRootProps) => {
  const [theme, setThemeState] = useState<Theme>(initialTheme)
  const [, startTransition] = useTransition()

  const setTheme = (next: Theme) => {
    setThemeState(next)
    startTransition(() => saveTheme(next))
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <div data-theme={theme} className={`dashboard-theme ${className}`}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used inside a ThemeRoot")
  }
  return context
}
