"use client"

import { BookOpen, CircleAlert, Folders, Users, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import type { AssistantMention } from "@/app/_lib/assistant/assistant-mentions"

const KIND_ICONS: Record<AssistantMention["kind"], LucideIcon> = {
  issue: CircleAlert,
  department: Users,
  project: Folders,
  knowledge: BookOpen,
}

type AlvyMentionListProps = {
  /** The listbox's id, for the field that drives it (`aria-controls`, `aria-activedescendant`). */
  id: string
  mentions: AssistantMention[]
  /** The one the arrow keys are on, which Enter picks. */
  activeIndex: number
  searching: boolean
  onPick: (mention: AssistantMention) => void
  /** The pointer moved over one: it becomes the active one. */
  onHover: (index: number) => void
}

/** The id of a mention's option, for `aria-activedescendant`. */
export const mentionOptionId = (listId: string, index: number) => `${listId}-${index}`

/**
 * What can be mentioned to Alvy, grouped by kind (issues, departments, projects, knowledge), for a field to
 * drive with the keyboard: it never takes focus itself. Dark-only.
 */
export const AlvyMentionList = ({ id, mentions, activeIndex, searching, onPick, onHover }: AlvyMentionListProps) => {
  const t = useTranslations("alvyMentions")

  if (mentions.length === 0) {
    return <p className="px-3 py-2.5 text-[12.5px] text-fg-muted">{t(searching ? "searching" : "empty")}</p>
  }

  return (
    <ul id={id} role="listbox" aria-label={t("label")} className="max-h-72 overflow-y-auto py-1">
      {mentions.map((mention, index) => {
        const Icon = KIND_ICONS[mention.kind]
        const firstOfKind = index === 0 || mentions[index - 1]?.kind !== mention.kind
        return (
          <li key={`${mention.kind}-${mention.id}`} role="presentation">
            {firstOfKind && (
              <p aria-hidden className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-fg-subtle uppercase">{t(`kinds.${mention.kind}`)}</p>
            )}
            <div
              id={mentionOptionId(id, index)}
              role="option"
              aria-selected={index === activeIndex}
              // keeps the focus in the field it was typed in
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(mention)}
              onMouseEnter={() => onHover(index)}
              className={`mx-1 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-fg-soft dark:text-[#e4e4e7] ${index === activeIndex ? "bg-fg/10 dark:bg-white/10" : ""}`}
            >
              <Icon aria-hidden size={14} className="shrink-0 text-fg-muted" />
              <span className="truncate">{mention.label}</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
