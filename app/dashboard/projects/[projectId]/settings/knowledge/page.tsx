"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Link2, Pencil, Plus, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { LinkArticleModal } from "@/app/_components/link-article-modal/LinkArticleModal"
import { LinkedArticleRow } from "@/app/_components/linked-article-row/LinkedArticleRow"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { knowledgeApi } from "@/app/_lib/knowledge/knowledge-api"
import { useProjectKnowledge, useProjectKnowledgeSuggestions } from "@/app/_lib/knowledge/project-knowledge"
import { knowledgeArticleHref } from "@/app/_lib/knowledge/spaces"
import { useKnowledgeSpaces } from "@/app/_lib/knowledge/use-knowledge-spaces"
import { useProject } from "../../project-context"

/**
 * The knowledge the project's team uses: items linked from any space of the
 * organization, and what Alveos suggests linking or writing from the project's
 * recent issues. A link grants no access: each member sees the linked items of
 * the spaces they read, and is told how many others there are.
 */
const ProjectKnowledgeSettingsPage = () => {
  const t = useTranslations("project.settings.knowledge")
  const tLinked = useTranslations("linkedArticle")
  const router = useRouter()
  const { project } = useProject()
  const { membership, spaces } = useKnowledgeSpaces()
  const knowledge = useProjectKnowledge(project.id)
  const [version, setVersion] = useState(0)
  const suggestions = useProjectKnowledgeSuggestions(project.id, version)
  const [linkOpen, setLinkOpen] = useState(false)
  const [failed, setFailed] = useState<"link" | "draft" | null>(null)
  const [drafting, setDrafting] = useState<number | null>(null)

  const departmentNames = new Map(spaces.flatMap(({ departmentId, name }) => (departmentId === null ? [] : [[departmentId, name] as const])))
  const linkedIds = new Set(knowledge.links.map(({ item }) => item.id))

  const change = async(action: Promise<boolean>) => {
    setFailed(null)
    if (await action) {
      // what's linked is no longer suggested
      setVersion((current) => current + 1)
      return true
    }
    setFailed("link")
    return false
  }

  // the draft goes to the issue's department, from its first issue: opened in the knowledge base to finish
  const draft = (issueId: number) => {
    setFailed(null)
    setDrafting(issueId)
    void knowledgeApi
      .draftArticleFromIssue(issueId)
      .then((article) => router.push(knowledgeArticleHref(article)))
      .catch(() => {
        setFailed("draft")
        setDrafting(null)
      })
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("subtitle")}</span>
      </div>

      {failed && <Callout tone="warning">{failed === "draft" ? t("suggestions.draftError") : t("linked.error")}</Callout>}

      <SectionCard
        title={t("linked.title")}
        action={
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => setLinkOpen(true)} disabled={!membership}>
            {t("linked.link")}
          </Button>
        }
      >
        {knowledge.links.length === 0 && !knowledge.loading ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("linked.empty")}</p>
        ) : (
          <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
            {knowledge.links.map(({ item, department }) => (
              <li key={item.id}>
                <LinkedArticleRow
                  item={item}
                  departmentName={department?.name ?? null}
                  action={
                    <Button
                      variant="ghost"
                      size="sm"
                      square
                      icon={X}
                      aria-label={t("linked.unlink", { title: item.title })}
                      title={t("linked.unlink", { title: item.title })}
                      onClick={() => void change(knowledge.unlink(item.id))}
                    />
                  }
                />
              </li>
            ))}
          </ul>
        )}
        {knowledge.hiddenCount > 0 && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("linked.hidden", { count: knowledge.hiddenCount })}</p>
        )}
      </SectionCard>

      {suggestions.length > 0 && (
        <SectionCard title={t("suggestions.title")} meta={<AiBadge size="sm">{t("suggestions.period")}</AiBadge>}>
          <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
            {suggestions.map((suggestion) => (
              <li key={`${suggestion.kind}-${suggestion.item?.id ?? suggestion.issueId ?? suggestion.topic}`} className="flex items-center gap-3 py-2.5">
                <p className="min-w-0 flex-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {t.rich(`suggestions.${suggestion.kind}`, {
                    topic: suggestion.topic,
                    count: suggestion.closedIssues ?? 0,
                    department: suggestion.department?.name ?? tLinked("organization"),
                    strong: (chunks) => <strong className="font-medium text-black dark:text-zinc-50">{chunks}</strong>,
                  })}
                </p>
                {suggestion.kind === "draft" && suggestion.issueId !== null ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Pencil}
                    loading={drafting === suggestion.issueId}
                    onClick={() => draft(suggestion.issueId ?? 0)}
                  >
                    {t("suggestions.draftAction")}
                  </Button>
                ) : suggestion.item ? (
                  <Button variant="secondary" size="sm" icon={Link2} onClick={() => suggestion.item && void change(knowledge.link(suggestion.item.id))}>
                    {t("suggestions.linkAction")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {membership && (
        <LinkArticleModal
          open={linkOpen}
          onClose={() => setLinkOpen(false)}
          organizationId={membership.organizationId}
          linkedIds={linkedIds}
          departmentNames={departmentNames}
          onLink={(item) => {
            void change(knowledge.link(item.id)).then((linked) => {
              if (linked) {
                setLinkOpen(false)
              }
            })
          }}
        />
      )}
    </div>
  )
}

export default ProjectKnowledgeSettingsPage
