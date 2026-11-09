export const themes = ["light", "dark"] as const

export type Theme = (typeof themes)[number]

/** Until someone picks one, the dashboard stays as it has always been: dark. */
export const defaultTheme: Theme = "dark"

export const THEME_COOKIE = "theme"

export const hasTheme = (value: string | undefined): value is Theme =>
  themes.includes(value as Theme)
