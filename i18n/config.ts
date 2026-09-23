import type { DateTimeFormatOptions } from "next-intl"

export const locales =["en", "it", "de", "ro"] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = "en"

// Each language in its own name, so it stays recognisable whatever the UI language.
export const localeNames: Record<Locale, string> = {
  en: "English",
  it: "Italiano",
  de: "Deutsch",
  ro: "Română",
}

export const LOCALE_COOKIE = "NEXT_LOCALE"

// e.g. 9/23/2026 in en, 23/9/2026 in it — for useFormatter().dateTime().
export const NUMERIC_DATE: DateTimeFormatOptions = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
}

export const hasLocale =(value: string | undefined): value is Locale =>
  locales.includes(value as Locale)
