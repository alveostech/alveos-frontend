"use server"

import { cookies } from "next/headers"
import { hasTheme, THEME_COOKIE } from "./config"

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

// Like the locale: the cookie is set server-side, so the next load renders in the chosen theme without a flash.
export const setTheme = async (theme: string): Promise<void> => {
  if (!hasTheme(theme)) {
    return
  }

  const cookieStore = await cookies()
  cookieStore.set(THEME_COOKIE, theme, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
  })
}
