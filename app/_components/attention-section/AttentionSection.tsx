import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { SectionCard } from "@/app/_components/section-card/SectionCard"

export type AttentionItem = {
  id: string
  /** Only the icon tells the kinds apart, e.g. red for the most urgent. */
  icon: LucideIcon
  iconClassName: string
  title: string
  detail: string
  /** What "Details" does, e.g. open the issue. */
  onDetails: () => void
}

type AttentionSectionProps = {
  /** Already in order, the most urgent first. */
  items: AttentionItem[]
  /** Items beyond the ones listed. */
  more: number
  /** Where "+N more" leads, e.g. the issues tab. */
  moreHref: string
}

/** "Needs you today": what's waiting, the most urgent first, each with a "Details" button. */
export const AttentionSection = ({ items, more, moreHref }: AttentionSectionProps) => {
  const t = useTranslations("attentionSection")

  return (
    <SectionCard title={t("title")}>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map(({ id, icon: Icon, iconClassName, title, detail, onDetails }) => (
            <li
              key={id}
              className="flex items-center gap-3 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 dark:border-white/[.145] dark:bg-white/[.03]"
            >
              <Icon aria-hidden className={`size-4 shrink-0 ${iconClassName}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-black dark:text-zinc-50">{title}</p>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{detail}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                aria-label={t("detailsFor", { title })}
                onClick={onDetails}
                className="shrink-0"
              >
                {t("details")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <Link
          href={moreHref}
          // Right-aligned with the items' edge.
          className="self-end text-xs text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          {t("more", { count: more })}
        </Link>
      )}
    </SectionCard>
  )
}
