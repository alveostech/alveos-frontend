import type { ReactNode } from "react"
import { useFormatter } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"

export type ActivityFeedItem = {
  id: number | string
  /** Who did it; shown as an avatar, and expected by name in `content`. */
  actor: string
  /** The sentence, already translated, e.g. "Marco R. moved … to In review". */
  content: ReactNode
  /** ISO date-time. */
  at: string
}

type ActivityFeedProps = {
  items: ActivityFeedItem[]
  /** ms since the epoch, for the "time ago" labels. */
  now: number
}

/** A log of who did what, newest first: avatar, sentence, and how long ago. */
export const ActivityFeed = ({ items, now }: ActivityFeedProps) => {
  const format = useFormatter()
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="flex gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
          {/* The actor is named in the sentence, so screen readers skip the avatar. */}
          <Avatar name={item.actor} size="md" decorative />
          <span className="leading-snug">
            {item.content}
            <span className="text-zinc-500 dark:text-zinc-400"> · {format.relativeTime(new Date(item.at), now)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
