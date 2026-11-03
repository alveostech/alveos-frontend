"use client"

import { useSyncExternalStore } from "react"
import { useTranslations } from "next-intl"
import { HOME_GREETING } from "./mockData"

type DayPart = "morning" | "afternoon" | "evening"

// Only the visitor's clock knows the right greeting, so this defers the check to the client,
// without a hydration mismatch. A greeting already on screen doesn't need to follow the clock.
const subscribeToDayPart = () => () => {}
const readDayPartOnServer = () => null
const readDayPart = (): DayPart => {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) {
    return "morning"
  }
  return hour >= 12 && hour < 18 ? "afternoon" : "evening"
}

export const HomeGreetingTitle = () => {
  const t = useTranslations("home.greeting")
  const dayPart = useSyncExternalStore(subscribeToDayPart, readDayPart, readDayPartOnServer)

  return (
    // Keeps its space until the client knows the hour, so nothing moves and no wrong greeting flashes.
    <span className={`text-[24px] leading-8 font-medium tracking-[-0.02em] text-[#ececec] ${dayPart ? "" : "invisible"}`}>
      {t(dayPart ?? "morning", { name: HOME_GREETING.name })}
    </span>
  )
}
