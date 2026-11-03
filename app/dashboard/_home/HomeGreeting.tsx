import { useFormatter, useTranslations } from "next-intl"
import { HOME_GREETING } from "./mockData"

export const HomeGreetingTitle = () => {
  const t = useTranslations("home.greeting")

  return (
    <span className="text-[30px] leading-tight font-normal tracking-[-0.02em] text-[#ececec]">
      {t("title", { name: HOME_GREETING.name })}
    </span>
  )
}

export const HomeGreetingSubtitle = () => {
  const t = useTranslations("home.greeting")
  const format = useFormatter()

  const date = format.dateTime(new Date(HOME_GREETING.date), { weekday: "long", day: "numeric", month: "long" })

  return <p className="text-[13px] text-[#a1a1aa]">{t("subtitle", { date, team: HOME_GREETING.team })}</p>
}
