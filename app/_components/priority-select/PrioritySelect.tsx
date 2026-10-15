"use client"

import { ChevronDown, ChevronsUp, ChevronUp, Equal, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Select } from "@/app/_components/input/Select"
import { ISSUE_PRIORITIES, type IssuePriority } from "@/app/_lib/issues/types"

/** Jira-style arrows: how far up, how urgent. */
const PRIORITY_ICONS: Record<IssuePriority, { icon: LucideIcon, color: string, stroke: number }> = {
  urgent: { icon: ChevronsUp, color: "#C92A2A", stroke: 2 },
  high: { icon: ChevronUp, color: "#E03131", stroke: 2 },
  medium: { icon: Equal, color: "#D08700", stroke: 2.5 },
  low: { icon: ChevronDown, color: "#1F5FBF", stroke: 2 },
}

export const PriorityIcon = ({ priority }: { priority: IssuePriority }) => {
  const { icon: Icon, color, stroke } = PRIORITY_ICONS[priority]
  return <Icon aria-hidden className="size-[15px] shrink-0" strokeWidth={stroke} style={{ color }} />
}

/*
 * Restyles the shared Select from outside, always light — also when the app is dark.
 * The open list is a popover in the top layer but still a descendant, so it's reached too.
 */
const SELECT_CLASSES = [
  "inline-block min-w-36",
  "[&_button[aria-haspopup]]:h-9! [&_button[aria-haspopup]]:gap-2! [&_button[aria-haspopup]]:rounded-lg! [&_button[aria-haspopup]]:border-[#DCE4E3]! [&_button[aria-haspopup]]:bg-white! [&_button[aria-haspopup]]:px-3! [&_button[aria-haspopup]]:text-[13.5px]!",
  "[&_button[aria-haspopup]:hover]:border-[#C9D4D3]! [&_button[aria-haspopup]:focus-visible]:outline-2 [&_button[aria-haspopup]:focus-visible]:outline-offset-2 [&_button[aria-haspopup]:focus-visible]:outline-[#0B6670]",
  "[&_button[aria-haspopup]>span]:text-[#12201F]! [&_button[aria-haspopup]>svg]:size-3! [&_button[aria-haspopup]>svg]:text-[#4F6260]!",
  "[&_ul]:border-[#DCE4E3]! [&_ul]:bg-white! [&_ul_button]:text-[13.5px]! [&_ul_button]:text-[#12201F]! [&_ul_button:hover]:bg-[#F2F5F5]!",
].join(" ")

type PrioritySelectProps = {
  id: string
  value: IssuePriority
  onChange: (value: IssuePriority) => void
}

/** Picks a priority, each level with its arrow. Always light. */
export const PrioritySelect = ({ id, value, onChange }: PrioritySelectProps) => {
  const t = useTranslations("prioritySelect")

  return (
    <div className={SELECT_CLASSES}>
      <Select
        id={id}
        value={value}
        onChange={(next) => onChange(next as IssuePriority)}
        options={ISSUE_PRIORITIES.map((priority) => ({
          value: priority,
          label: (
            <span className="inline-flex items-center gap-2">
              <PriorityIcon priority={priority} />
              {t(priority)}
            </span>
          ),
        }))}
      />
    </div>
  )
}
