"use client"

import { BookOpen } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Callout } from "@/app/_components/callout/Callout"
import { IssueChecklist } from "@/app/_components/issue-detail/IssueChecklist"
import { IssueChips } from "@/app/_components/issue-detail/IssueChips"
import { IssueComposer } from "@/app/_components/issue-detail/IssueComposer"
import { IssueConversation } from "@/app/_components/issue-detail/IssueConversation"
import { IssueProperties } from "@/app/_components/issue-detail/IssueProperties"
import { IssueAttachButton, IssueSourceList } from "@/app/_components/issue-detail/IssueSources"
import { IssueVisibilityNote } from "@/app/_components/issue-detail/IssueVisibilityNote"
import { RelatedKnowledge } from "@/app/_components/related-knowledge/RelatedKnowledge"
import { useSourceReviewDrawer } from "@/app/_components/issue-detail/use-source-review-drawer"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SourceReviewDrawer } from "@/app/_components/source-review/SourceReviewDrawer"
import { uploadIssueAttachment } from "@/app/_lib/issues/issue-attachments"
import type { IssueDetailData } from "@/app/_lib/issues/use-issue-detail"
import { useLocalIssue } from "@/app/_lib/issues/use-local-issue"
import { useIssueRelatedKnowledge } from "@/app/_lib/knowledge/use-issue-related-knowledge"

const CARD_CLASSES = "flex min-w-0 flex-col rounded-xl border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-black"

// The body of an issue's page, once loaded: what it is, its work, its
// conversation, and its properties on the side. Someone it was shared with can read and comment,
// so everything else is disabled for them. Sources stay local.
export const IssueDetailView = ({ data, onManageAccess }: { data: IssueDetailData, onManageAccess?: () => void }) => {
  const t = useTranslations("issueDetail")
  const format = useFormatter()
  const { now, today } = data
  const local = useLocalIssue(data.issue, true)
  const { issue } = local
  const sourceReview = useSourceReviewDrawer(local)
  const doneItems = issue.checklistItems.filter((item) => item.doneAt !== null).length
  const relatedKnowledge = useIssueRelatedKnowledge(issue.id, `${issue.title}\n${issue.description}`)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <IssueChips issue={issue} now={now} showStatus />
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {t(`opened.${issue.requester.channel}`, {
            relative: format.relativeTime(new Date(issue.openedAt), now),
            name: issue.requester.name,
          })}
        </span>
      </div>

      <IssueVisibilityNote issue={issue} onManageAccess={onManageAccess} />
      {local.editFailed && <Callout tone="warning">{t("editError")}</Callout>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <SectionCard title={t("description")}>
            {issue.description ? (
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{issue.description}</p>
            ) : (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noDescription")}</p>
            )}
          </SectionCard>

          <SectionCard
            title={t("checklist.title")}
            meta={
              issue.checklistItems.length > 0 &&
              t("checklist.progress", { done: doneItems, total: issue.checklistItems.length })
            }
          >
            <fieldset disabled={data.readOnly} className="contents">
              <IssueChecklist
                id="issue-checklist"
                items={issue.checklistItems}
                people={data.options.people}
                onEdit={local.editChecklist}
                now={now}
                today={today}
              />
            </fieldset>
          </SectionCard>

          <SectionCard
            title={t("sources.title")}
            meta={issue.sources.length > 0 ? format.number(issue.sources.length) : undefined}
            action={!data.readOnly && <IssueAttachButton onAttach={local.attach} />}
          >
            <IssueSourceList sources={issue.sources} onOpenSource={sourceReview.openReview} />
          </SectionCard>

          <SectionCard title={t("relatedKnowledge")} icon={<BookOpen className="size-4 text-zinc-400" aria-hidden="true" />}>
            <RelatedKnowledge {...relatedKnowledge} />
          </SectionCard>

          <section aria-label={t("conversation.label")} className={CARD_CLASSES}>
            <IssueConversation id="issue-conversation" entries={issue.conversation} now={now}>
              <IssueComposer
                id="issue-composer"
                requester={issue.requester.name}
                people={data.options.people}
                onSend={local.send}
                onUpload={(file) => uploadIssueAttachment(issue.id, file)}
              />
            </IssueConversation>
          </section>
        </div>

        <fieldset disabled={data.readOnly} className="contents">
          <IssueProperties issue={issue} options={data.options} onEdit={local.edit} now={now} />
        </fieldset>
      </div>

      <SourceReviewDrawer {...sourceReview.drawerProps} />
    </div>
  )
}
