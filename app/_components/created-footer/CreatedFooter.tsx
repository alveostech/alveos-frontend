"use client"

import { CalendarDays } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { NUMERIC_DATE } from "@/i18n/config"
import { Avatar, type AvatarColor } from "@/app/_components/avatar/Avatar"

type CreatedFooterProps = {
  createdAt: Date
  /** Left out when unknown: only the date shows. */
  creator?: { name: string, avatarColor?: AvatarColor } | null
}

/** A card's bottom line: when it was created on the left, who created it on the right. */
export const CreatedFooter = ({ createdAt, creator }: CreatedFooterProps) => {
  const t = useTranslations("createdFooter")
  const format = useFormatter()

  return (
    // Below a divider, like the card's other sections.
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-black/8 pt-3 text-xs text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays aria-hidden className="size-3.5 shrink-0" />
        {t("created", { date: format.dateTime(createdAt, NUMERIC_DATE) })}
      </span>
      {creator && (
        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
          <Avatar name={creator.name} color={creator.avatarColor} size="sm" decorative />
          <span className="truncate">{creator.name}</span>
        </span>
      )}
    </div>
  )
}
