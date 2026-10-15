"use client"

import type { ReactNode } from "react"
import { Sparkles, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"

export type AiFinding = {
  id: string
  icon: LucideIcon
  /** E.g. "Similar tickets · 3". */
  label: ReactNode
  onView?: () => void
}

type AiFindingsCardProps = {
  /** What the assistant concluded, e.g. which knowledge base has an answer. */
  headline: ReactNode
  findings: AiFinding[]
}

/** What the AI assistant found while a ticket is written: an answer, similar tickets, duplicates. Always light. */
export const AiFindingsCard = ({ headline, findings }: AiFindingsCardProps) => {
  const t = useTranslations("aiFindings")

  return (
    <section className="flex flex-col gap-2.5 rounded-[14px] border border-[#DCE4E3] bg-white px-2.5 pt-3 pb-2.5">
      <p className="flex items-center gap-2.5 px-1.5 text-[13px] text-[#12201F]">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#E6F4F2] text-[#0B6670]">
          <Sparkles className="size-3.5" strokeWidth={2} />
        </span>
        {headline}
      </p>
      {findings.length > 0 && (
        <ul className="flex flex-col gap-2">
          {findings.map(({ id, icon: Icon, label, onView }) => (
            <li key={id} className="flex min-h-11 items-center gap-3 rounded-[10px] border border-[#F5DDB8] bg-[#FFF4E5] pr-2 pl-4 text-[13px] text-[#7C3A06]">
              <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2} />
              <span className="min-w-0 flex-1">{label}</span>
              <button
                type="button"
                onClick={onView}
                className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs text-[#3D504E] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
              >
                {t("view")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
