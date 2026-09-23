"use client"

import { useTransition } from "react"
import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { locales, localeNames, type Locale } from "@/i18n/config"
import { setLocale } from "@/i18n/actions"

type LocaleSwitcherProps = {
  /** Classes for each language row, so the switcher blends into the menu it sits in. */
  itemClassName?: string
  /** Called once the chosen locale is applied — e.g. to close the parent menu. */
  onChange?: () => void
}

export const LocaleSwitcher = ({ itemClassName = "", onChange }: LocaleSwitcherProps) => {
  const t = useTranslations("localeSwitcher")
  const currentLocale = useLocale()
  const [pending, startTransition] = useTransition()

  const select = (locale: Locale) => {
    if (locale === currentLocale) {
      onChange?.()
      return
    }
    startTransition(async () => {
      await setLocale(locale)
      onChange?.()
    })
  }

  return (
    <div role="group" aria-label={t("label")}>
      <p
        aria-hidden="true"
        className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400"
      >
        {t("label")}
      </p>
      {locales.map((locale) => {
        const selected = locale === currentLocale
        return (
          <button
            key={locale}
            type="button"
            role="menuitemradio"
            aria-checked={selected}
            lang={locale}
            disabled={pending}
            onClick={() => select(locale)}
            className={`${itemClassName} disabled:cursor-wait`}
          >
            <Check className={`size-4 shrink-0 ${selected ? "" : "invisible"}`} />
            {localeNames[locale]}
          </button>
        )
      })}
    </div>
  )
}
