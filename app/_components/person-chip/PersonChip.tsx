import type { ReactNode } from "react"
import { Avatar, type AvatarColor } from "@/app/_components/avatar/Avatar"

type PersonChipProps = {
  name: string
  /** What the chip reads, e.g. "Giulia Sarti (you)"; defaults to the name. */
  label?: ReactNode
  /** The person's saved avatar colour; without one, it's derived from the name. */
  color?: AvatarColor
}

/** A person already picked for a field: avatar and name in a pill. */
export const PersonChip = ({ name, label, color }: PersonChipProps) => (
  <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-black/8 bg-white pr-2.5 pl-1 text-sm text-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50">
    <Avatar name={name} color={color} size="md"/>
    <span aria-hidden={label === undefined}>{label ?? name}</span>
  </span>
)
