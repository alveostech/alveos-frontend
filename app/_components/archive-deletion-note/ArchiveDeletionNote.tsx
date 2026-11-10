"use client"

import { useState } from "react"
import { Clock } from "lucide-react"
import { useTranslations } from "next-intl"

const DAY_MS = 24 * 60 * 60 * 1000

type ArchiveDeletionNoteProps = {
  /** ISO date-time it was archived; null for one archived before the date was kept: it counts from tonight. */
  archivedAt: string | null
  /** The organization's retention for what it is; null: kept until someone deletes it. */
  retentionDays: number | null
}

/** Under an archived project or department: when the nightly job deletes it, or that it's kept until deleted by hand. */
export const ArchiveDeletionNote = ({ archivedAt, retentionDays }: ArchiveDeletionNoteProps) => {
  const t = useTranslations("archiveDeletionNote")
  // read once: the days left don't need to tick while the page is open
  const [now] = useState(() => Date.now())
  const archived = archivedAt ? new Date(archivedAt).getTime() : now
  const daysLeft = retentionDays === null ? null : Math.max(0, Math.ceil((archived + retentionDays * DAY_MS - now) / DAY_MS))

  return (
    <p className="mt-1.5 flex items-center gap-1.5 px-1 text-xs text-zinc-500 dark:text-zinc-400">
      <Clock aria-hidden className="size-3.5 shrink-0" />
      {daysLeft === null ? t("kept") : t("deletedIn", { days: daysLeft })}
    </p>
  )
}
