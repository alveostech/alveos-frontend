"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BookOpen, Copy, FilePen, FolderKanban, Lock } from "lucide-react"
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
import { SimilarIssueList } from "@/app/_components/similar-issues/SimilarIssueList"
import { useSourceReviewDrawer } from "@/app/_components/issue-detail/use-source-review-drawer"
import { Button } from "@/app/_components/button/Button"
import { Menu } from "@/app/_components/menu/Menu"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SourceReviewDrawer } from "@/app/_components/source-review/SourceReviewDrawer"
import { draftIssueReply } from "@/app/_lib/issues/issue-ai"
import { uploadIssueAttachment } from "@/app/_lib/issues/issue-attachments"
import type { IssueDetailData } from "@/app/_lib/issues/use-issue-detail"
import { useIssueSources } from "@/app/_lib/issues/use-issue-sources"
import { useLocalIssue } from "@/app/_lib/issues/use-local-issue"
import { useSimilarIssues } from "@/app/_lib/issues/use-similar-issues"
import { type ArticleDraftSpace, knowledgeApi } from "@/app/_lib/knowledge/knowledge-api"
import { canWriteSpace, knowledgeArticleHref } from "@/app/_lib/knowledge/spaces"
import { useIssueRelatedKnowledge } from "@/app/_lib/knowledge/use-issue-related-knowledge"
import { useKnowledgeSpaces } from "@/app/_lib/knowledge/use-knowledge-spaces"
import { useSession } from "@/app/_providers/session-provider"

const CARD_CLASSES = "flex min-w-0 flex-col rounded-xl border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-black"

// The body of an issue's page, once loaded: what it is, its work, its
// conversation, and its properties on the side. Someone it was shared with can read and comment,
// so everything else is disabled for them, sources included. `onReload` loads the issue again, e.g.
// once a source's review changed it.
export const IssueDetailView = ({ data, onManageAccess, onReload }: { data: IssueDetailData, onManageAccess?: () => void, onReload: () => void }) => {
  const t = useTranslations("issueDetail")
  const format = useFormatter()
  const { now, today } = data
  const local = useLocalIssue(data.issue, true)
  const { issue } = local
  const sources = useIssueSources(data.readOnly ? null : issue, onReload)
  const sourceReview = useSourceReviewDrawer(issue, sources)
  const doneItems = issue.checklistItems.filter((item) => item.doneAt !== null).length
  const relatedKnowledge = useIssueRelatedKnowledge(issue.id, `${issue.title}\n${issue.description}`)
  const similarIssues = useSimilarIssues(issue.id, `${issue.title}\n${issue.description}`)
  const router = useRouter()
  const { memberships, activeOrganizationId } = useSession()
  const membership = memberships.find((m) => m.organizationId === activeOrganizationId)
  // the article goes to the department's space or, for an issue in a project, the project's: offered
  // in the ones the user writes (a project's space is listed when they read it, and written unless archived)
  const { spaces } = useKnowledgeSpaces()
  const departmentSpace = { departmentId: issue.department.id, projectId: null, name: issue.department.name }
  const projectSpace = issue.project ? spaces.find((space) => space.projectId === issue.project?.id) : undefined
  const draftTargets = data.readOnly
    ? []
    : [
        ...(canWriteSpace(departmentSpace, membership) ? [{ space: "DEPARTMENT" as const, name: departmentSpace.name }] : []),
        ...(projectSpace && canWriteSpace(projectSpace, membership) ? [{ space: "PROJECT" as const, name: projectSpace.name }] : []),
      ]
  const writesKnowledge = draftTargets.length > 0
  const [drafting, setDrafting] = useState(false)
  const [draftError, setDraftError] = useState(false)

  // opens the draft (or the article the issue already has) in the knowledge base, to finish and publish
  const writeArticle = (space: ArticleDraftSpace) => {
    setDrafting(true)
    setDraftError(false)
    void knowledgeApi
      .draftArticleFromIssue(issue.id, space)
      .then((article) => router.push(knowledgeArticleHref(article)))
      .catch(() => {
        setDraftError(true)
        setDrafting(false)
      })
  }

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

          {!data.readOnly && (
            <SectionCard
              title={t("sources.title")}
              meta={sources.sources.length > 0 ? format.number(sources.sources.length) : undefined}
              action={<IssueAttachButton onAttach={(files) => void sources.attach(files)} />}
            >
              <IssueSourceList
                sources={sources.sources}
                onOpenSource={sourceReview.openReview}
                onRetrySource={(source) => void sources.retry(source.id)}
              />
              {sources.refused > 0 && (
                <p role="alert" className="mt-2 text-xs text-red-700 dark:text-red-400">{t("sources.refused", { count: sources.refused })}</p>
              )}
            </SectionCard>
          )}

          <SectionCard
            title={t("relatedKnowledge")}
            icon={<BookOpen className="size-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />}
            action={
              draftTargets.length > 1 ? (
                <Menu
                  id="issue-write-article-menu"
                  align="end"
                  items={draftTargets.map(({ space, name }) => ({
                    id: space,
                    label: t(space === "PROJECT" ? "writeArticle.inProject" : "writeArticle.inDepartment", { name }),
                    icon: space === "PROJECT" ? FolderKanban : Lock,
                    onSelect: () => writeArticle(space),
                  }))}
                  trigger={{ size: "sm", variant: "secondary", icon: FilePen, loading: drafting, children: t("writeArticle.action") }}
                />
              ) : (
                draftTargets[0] && (
                  <Button size="sm" variant="secondary" icon={FilePen} loading={drafting} onClick={() => writeArticle(draftTargets[0].space)}>
                    {t("writeArticle.action")}
                  </Button>
                )
              )
            }
          >
            {writesKnowledge && issue.status.kind === "DONE" && (
              <p className="text-sm text-zinc-600 dark:text-zinc-300">{t("writeArticle.prompt")}</p>
            )}
            {draftError && <Callout tone="warning">{t("writeArticle.error")}</Callout>}
            <RelatedKnowledge {...relatedKnowledge} />
          </SectionCard>

          {/* only when there are some: most issues have no twin */}
          {similarIssues.length > 0 && (
            <SectionCard title={t("similarIssues")} icon={<Copy className="size-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />}>
              <SimilarIssueList items={similarIssues} />
            </SectionCard>
          )}

          <section aria-label={t("conversation.label")} className={CARD_CLASSES}>
            <IssueConversation id="issue-conversation" entries={issue.conversation} now={now}>
              <IssueComposer
                id="issue-composer"
                requester={issue.requester.name}
                people={data.options.people}
                onSend={local.send}
                onUpload={(file) => uploadIssueAttachment(issue.id, file)}
                onDraft={data.readOnly ? undefined : () => draftIssueReply(issue.id)}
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
