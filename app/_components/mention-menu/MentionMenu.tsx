"use client"

import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import type { PersonRef } from "@/app/_lib/issues/types"

type MentionMenuProps = {
  id: string
  /** The people matching what's typed after "@", best first; the first is what Enter picks. */
  people: PersonRef[]
  onPick: (person: PersonRef) => void
}

/** The people an "@" in a text field can mention, in a list that opens above the field. Put it in a `relative` box. */
export const MentionMenu = ({ id, people, onPick }: MentionMenuProps) => {
  const t = useTranslations("mentionMenu")

  if (people.length === 0) {
    return null
  }

  return (
    <ul
      id={id}
      role="listbox"
      aria-label={t("label")}
      className="absolute bottom-full left-0 z-10 mb-1 w-64 max-w-full overflow-hidden rounded-lg border border-black/10 bg-white py-1 shadow-lg dark:border-white/15 dark:bg-zinc-900"
    >
      {people.map((person, index) => (
        <li key={person.id} role="option" aria-selected={index === 0}>
          <button
            type="button"
            // keeps the focus (and the caret) in the field
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(person)}
            className={`flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-sm text-black hover:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10 ${
              index === 0 ? "bg-black/[.03] dark:bg-white/5" : ""
            }`}
          >
            <Avatar name={person.name} decorative />
            <span className="truncate">{person.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
