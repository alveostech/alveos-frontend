import { cookies, headers } from "next/headers"
import { getRequestConfig } from "next-intl/server"
import { defaultLocale, hasLocale, LOCALE_COOKIE, type Locale } from "./config"

type Messages = { [key: string]: string | Messages }

// Picks the first supported language from e.g. "it-IT,it;q=0.9,en;q=0.8".
const matchAcceptLanguage = (header: string | null): Locale | undefined =>
  header
    ?.split(",")
    .map((entry) => {
      const [tag, q] = entry.trim().split(";q=")
      return { language: tag.split("-")[0].toLowerCase(), q: Number(q ?? 1) }
    })
    .sort((a, b) => b.q - a.q)
    .map(({ language }) => language)
    .find(hasLocale)

const resolveLocale = async (): Promise<Locale> => {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value
  if (hasLocale(cookieLocale)) {
    return cookieLocale
  }

  return (
    matchAcceptLanguage((await headers()).get("accept-language")) ??
    defaultLocale
  )
}

// Untranslated keys fall back to English instead of rendering the raw key.
const mergeMessages = (base: Messages, override: Messages): Messages =>
  Object.fromEntries(
    Object.entries(base).map(([key, baseValue]) => {
      const value = override[key]
      // A list (read with `t.raw`) is one value: merged by key, it would come out an object.
      if (typeof baseValue === "object" && typeof value === "object" && !Array.isArray(baseValue)) {
        return [key, mergeMessages(baseValue, value)]
      }
      return [key, value ?? baseValue]
    }),
  )

const loadMessages = async (locale: Locale): Promise<Messages> =>
  (await import(`../messages/${locale}.json`)).default

export default getRequestConfig(async () => {
  const locale = await resolveLocale()
  const fallback = await loadMessages(defaultLocale)
  const messages =
    locale === defaultLocale
      ? fallback
      : mergeMessages(fallback, await loadMessages(locale))

  return { locale, messages }
})
