import { useFormatter, useTranslations } from "next-intl"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import type { IssueStatusKind } from "@/app/_lib/issues/types"

const KINDS: IssueStatusKind[] = ["OPEN", "WAITING", "DONE"]

type StatusKindCounts = Record<IssueStatusKind, number>

/**
 * How a set of issues splits across Open, Waiting and Done, as one bar —
 * e.g. a project's progress. Empty, it's just the grey track.
 * `kinds` narrows it to some kinds, e.g. only the unfinished ones, splitting the bar among them.
 */
export const StatusKindProgress = ({ counts, kinds }: { counts: StatusKindCounts, kinds?: IssueStatusKind[] }) => {
  const t = useTranslations("statusKindProgress")
  const format = useFormatter()
  const shown = kinds ?? KINDS
  const total = shown.reduce((sum, kind) => sum + counts[kind], 0)

  if (total === 0) {
    return <span aria-hidden="true" className="block h-1.5 rounded-full bg-zinc-100 dark:bg-white/10" />
  }

  return (
    <span
      role="img"
      aria-label={
        kinds
          ? format.list(kinds.map((kind) => t(kind, { count: counts[kind] })))
          : t("summary", { open: counts.OPEN, waiting: counts.WAITING, done: counts.DONE })
      }
      className="flex h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10"
    >
      {shown.map(
        (kind) =>
          counts[kind] > 0 && (
            <span
              key={kind}
              className={STATUS_KIND_COLOR_CLASSES[kind]}
              style={{ width: `${(counts[kind] / total) * 100}%` }}
            />
          ),
      )}
    </span>
  )
}

/**
 * The legend of a `StatusKindProgress`: a dot and a count per kind, kinds with none left out.
 * `kinds` narrows it to some kinds, e.g. only the unfinished ones.
 */
export const StatusKindLegend = ({ counts, kinds = KINDS }: { counts: StatusKindCounts, kinds?: IssueStatusKind[] }) => {
  const t = useTranslations("statusKindProgress")
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
      {kinds.map(
        (kind) =>
          counts[kind] > 0 && (
            <span key={kind} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2 rounded-full ${STATUS_KIND_COLOR_CLASSES[kind]}`} />
              {t(kind, { count: counts[kind] })}
            </span>
          ),
      )}
    </span>
  )
}
