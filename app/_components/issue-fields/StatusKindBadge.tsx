import { useTranslations } from "next-intl"
import type { IssueStatusKind } from "@/app/_lib/issues/types"

const KIND_CLASSES: Record<IssueStatusKind, string> = {
  open: "bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  waiting: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  done: "bg-green-50 text-green-800 dark:bg-green-500/15 dark:text-green-300",
}

/** A status kind's solid colour: its dot, its share of a progress bar. */
export const STATUS_KIND_COLOR_CLASSES: Record<IssueStatusKind, string> = {
  open: "bg-blue-500",
  waiting: "bg-amber-500",
  done: "bg-green-600",
}

/** A status's kind as a coloured dot, before its name (e.g. a list group's header). */
export const StatusKindDot = ({ kind }: { kind: IssueStatusKind }) => {
  const t = useTranslations("statusKind")
  return <span role="img" aria-label={t(kind)} title={t(kind)} className={`size-2 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[kind]}`} />
}

/** What a status means to the platform (Open, Waiting, Done), e.g. on a board column. */
export const StatusKindBadge = ({ kind }: { kind: IssueStatusKind }) => {
  const t = useTranslations("statusKind")
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${KIND_CLASSES[kind]}`}>
      {t(kind)}
    </span>
  )
}
