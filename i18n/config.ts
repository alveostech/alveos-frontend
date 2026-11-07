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

// NUMERIC_DATE with the time, e.g. 9/23/2026, 2:05 PM in en — for logs, where the hour matters.
export const NUMERIC_DATE_TIME: DateTimeFormatOptions = {
  ...NUMERIC_DATE,
  hour: "numeric",
  minute: "2-digit",
}

export const hasLocale =(value: string | undefined): value is Locale =>
  locales.includes(value as Locale)
