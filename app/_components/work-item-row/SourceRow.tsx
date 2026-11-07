import { AudioLines, FileText, Image, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import type { Source, SourceKind } from "@/app/_lib/issues/types"
import { WorkItemMeta, WorkItemRow } from "./WorkItemRow"

const KIND_ICONS: Record<SourceKind, LucideIcon> = {
  document: FileText,
  image: Image,
  recording: AudioLines,
}

type SourceRowProps = {
  source: Source
  onReview?: () => void
  /** Opens the issue the source is on, e.g. in the drawer. */
  onOpen?: () => void
}

/** A source waiting for its change set to be reviewed, with the issue it was uploaded to. */
export const SourceRow = ({ source, onReview, onOpen }: SourceRowProps) => {
  const t = useTranslations("workItemRow")
  const Icon = KIND_ICONS[source.kind]
  return (
    <WorkItemRow
      leading={
        <Icon
          size={16}
          role="img"
          aria-label={t(`sourceKinds.${source.kind}`)}
          className="text-zinc-500 dark:text-zinc-400"
        />
      }
      title={source.title}
      onOpen={onOpen}
      meta={
        <>
          <WorkItemMeta>{t("proposedChanges", { count: source.proposedChanges })}</WorkItemMeta>
          <WorkItemMeta>{t("onIssue", { title: source.issue.title })}</WorkItemMeta>
        </>
      }
      action={
        <Button variant="secondary" size="sm" onClick={onReview}>
          {t("review")}
        </Button>
      }
    />
  )
}
