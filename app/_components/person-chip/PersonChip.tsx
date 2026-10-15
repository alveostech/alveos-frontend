import type { ReactNode } from "react"
import { Avatar } from "@/app/_components/avatar/Avatar"

type PersonChipProps = {
  name: string
  /** What the chip reads, e.g. "Giulia Sarti (you)"; defaults to the name. */
  label?: ReactNode
}

/** A person already picked for a field: avatar and name in a pill. Always light. */
export const PersonChip = ({ name, label }: PersonChipProps) => (
  <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#DCE4E3] bg-white pr-2.5 pl-1 text-[13px] text-[#12201F]">
    <Avatar name={name} size="base" ring="none" />
    <span aria-hidden={label === undefined}>{label ?? name}</span>
  </span>
)
