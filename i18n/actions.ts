"use server"

import { cookies } from "next/headers"
import { hasLocale, LOCALE_COOKIE } from "./config"

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

// Setting the cookie inside a Server Action re-renders the current route with
// the new locale in the same roundtrip — no full reload, client state is kept.
export const setLocale = async (locale: string): Promise<void> => {
  if (!hasLocale(locale)) {
    return
  }

  const cookieStore = await cookies()
  cookieStore.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
  })
}
