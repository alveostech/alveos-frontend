"use client"

import { ChevronDown, ChevronsUp, ChevronUp, Equal, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Select } from "@/app/_components/input/Select"
import { PRIORITY_COLOR_VARS } from "@/app/_components/issue-card/IssueFields"
import { ISSUE_PRIORITIES, type IssuePriority } from "@/app/_lib/issues/types"

/** Jira-style arrows: how far up, how urgent. */
const PRIORITY_ICONS: Record<IssuePriority, { icon: LucideIcon, stroke: number }> = {
  urgent: { icon: ChevronsUp, stroke: 2 },
  high: { icon: ChevronUp, stroke: 2 },
  medium: { icon: Equal, stroke: 2.5 },
  low: { icon: ChevronDown, stroke: 2 },
}

export const PriorityIcon = ({ priority }: { priority: IssuePriority }) => {
  const { icon: Icon, stroke } = PRIORITY_ICONS[priority]
  return <Icon aria-hidden className="size-4 shrink-0" strokeWidth={stroke} style={{ color: PRIORITY_COLOR_VARS[priority] }} />
}

type PrioritySelectProps = {
  id: string
  value: IssuePriority
  onChange: (value: IssuePriority) => void
}

/** Picks a priority, each level with its arrow. */
export const PrioritySelect = ({ id, value, onChange }: PrioritySelectProps) => {
  const t = useTranslations("prioritySelect")

  return (
    <div className="w-44">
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
