import { useFormatter, useTranslations } from "next-intl"
import { HOME_GREETING } from "./mockData"

export const HomeGreeting = () => {
  const t = useTranslations("home.greeting")
  const format = useFormatter()

  const date = format.dateTime(new Date(HOME_GREETING.date), { weekday: "long", day: "numeric", month: "long" })

  return (
    <div className="mb-[18px] flex flex-wrap items-end gap-y-2">
      <h2 className="m-0 text-[40px] leading-tight font-normal tracking-[-0.03em] text-[#ececec]">
        {t("title", { name: HOME_GREETING.name })}
      </h2>
      <p className="mb-2 ml-4 text-[13px] text-[#a1a1aa]">{t("subtitle", { date, team: HOME_GREETING.team })}</p>
    </div>
  )
}
