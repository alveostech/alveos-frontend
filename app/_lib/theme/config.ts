export const themes = ["light", "dark"] as const

export type Theme = (typeof themes)[number]

/** Until someone picks one, the dashboard is light. */
export const defaultTheme: Theme = "light"

export const THEME_COOKIE = "theme"

export const hasTheme = (value: string | undefined): value is Theme =>
  themes.includes(value as Theme)
