import type { ReactNode } from "react"
import { Avatar, type AvatarColor } from "@/app/_components/avatar/Avatar"

type UserIdentityProps = {
  name: string
  email: string
  avatarColor: AvatarColor
  /** After the name — e.g. a "You" chip. */
  badge?: ReactNode
}

/** A person as a table cell or list row: avatar, name and email. */
export const UserIdentity = ({ name, email, avatarColor, badge }: UserIdentityProps) => (
  <div className="flex min-w-0 items-center gap-3">
    <Avatar name={name} color={avatarColor} size="lg" decorative />
    <div className="flex min-w-0 flex-col">
      <span className="flex items-center gap-2 font-medium text-black dark:text-zinc-50">
        <span className="truncate">{name}</span>
        {badge}
      </span>
      <span className="truncate text-xs text-zinc-500">{email}</span>
    </div>
  </div>
)
