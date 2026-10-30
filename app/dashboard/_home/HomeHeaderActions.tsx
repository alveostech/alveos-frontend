import { Bell, Calendar } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { UNREAD_NOTIFICATIONS } from "./mockData"

export const HomeHeaderActions = () => {
  const t = useTranslations("home.greeting")

  return (
    <>
      <Button variant="surface" size="sm" square pill icon={Calendar} aria-label={t("calendar")} />
      <span className="relative flex">
        <Button
          variant="surface"
          size="sm"
          square
          pill
          icon={Bell}
          aria-label={t("notifications", { count: UNREAD_NOTIFICATIONS })}
        />
        {UNREAD_NOTIFICATIONS > 0 && (
          <span aria-hidden className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-[#ef4444]" />
        )}
      </span>
    </>
  )
}
