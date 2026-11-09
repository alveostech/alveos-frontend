import { cookies } from "next/headers"
import { defaultTheme, hasTheme, THEME_COOKIE, type Theme } from "./config"

/** The theme saved in the cookie, or the default. For server components (the dashboard's layouts). */
export const getTheme = async (): Promise<Theme> => {
  const value = (await cookies()).get(THEME_COOKIE)?.value
  return hasTheme(value) ? value : defaultTheme
}
