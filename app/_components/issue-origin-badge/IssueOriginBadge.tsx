import { useTranslations } from "next-intl"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import type { IssueEntryOrigin } from "@/app/_lib/issues/types"

const AI_ORIGINS: ReadonlySet<IssueEntryOrigin> = new Set(["ai", "alvy", "mcp"])

/**
 * Where an entry of an issue's conversation came from, when it wasn't made by hand in the app:
 * the AI's violet pill for what the AI did, a neutral one for the customer's channels.
 */
export const IssueOriginBadge = ({ origin }: { origin: IssueEntryOrigin }) => {
  const t = useTranslations("issueDetail.conversation")
  const label = t(`origin.${origin}`)

  return (
    <span title={t(`originHint.${origin}`)} className="inline-flex align-middle">
      {AI_ORIGINS.has(origin) ? (
        <AiBadge size="sm">{label}</AiBadge>
      ) : (
        <span className="inline-flex h-5 shrink-0 items-center rounded-full border border-black/8 px-2 text-xs font-medium text-zinc-600 dark:border-white/[.145] dark:text-zinc-300">
          {label}
        </span>
      )}
    </span>
  )
}
