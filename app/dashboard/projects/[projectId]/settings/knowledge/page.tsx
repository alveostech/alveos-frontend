"use client"

import { useState } from "react"
import { Link2, Pencil, Plus, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import { Button } from "@/app/_components/button/Button"
import { LinkArticleModal } from "@/app/_components/link-article-modal/LinkArticleModal"
import { LinkedArticleRow } from "@/app/_components/linked-article-row/LinkedArticleRow"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingSelectRow } from "@/app/_components/setting-row/SettingSelectRow"
import { SettingSwitchRow } from "@/app/_components/setting-row/SettingSwitchRow"
import { MOCK_ARTICLES } from "@/app/_lib/issues/knowledge-mock"
import { PROJECT_ARTICLE_DESTINATIONS, type LinkedArticle, type ProjectKnowledge } from "@/app/_lib/issues/types"
import { useProject } from "../../project-context"

/**
 * The articles and procedures the project's team uses: linked from any department, with the
 * assistant's suggestions and who sees them. Each change applies at once, in memory only
 * until the API has project knowledge. "Draft article" doesn't open anything yet.
 */
const ProjectKnowledgeSettingsPage = () => {
  const t = useTranslations("project.settings.knowledge")
  const { project, updateProject } = useProject()
  const { knowledge } = project
  const department = project.leadDepartment.name
  const [linkOpen, setLinkOpen] = useState(false)

  const linkedIds = new Set(knowledge.articles.map(({ id }) => id))
  // a suggested article linked from the modal is no longer a suggestion
  const suggestions = knowledge.suggestions.filter((suggestion) => suggestion.kind !== "link" || !linkedIds.has(suggestion.article.id))

  const change = (next: Partial<ProjectKnowledge>) => updateProject({ ...project, knowledge: { ...knowledge, ...next } })

  const link = (article: LinkedArticle) =>
    change({
      articles: [...knowledge.articles, article],
      suggestions: knowledge.suggestions.filter((suggestion) => suggestion.kind !== "link" || suggestion.article.id !== article.id),
    })

  const unlink = (articleId: number) => change({ articles: knowledge.articles.filter(({ id }) => id !== articleId) })

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("subtitle")}</span>
      </div>

      <SectionCard
        title={t("linked.title")}
        action={
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => setLinkOpen(true)}>
            {t("linked.link")}
          </Button>
        }
      >
        {knowledge.articles.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("linked.empty")}</p>
        ) : (
          <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
            {knowledge.articles.map((article) => (
              <li key={article.id}>
                <LinkedArticleRow
                  article={article}
                  action={
                    <Button
                      variant="ghost"
                      size="sm"
                      square
                      icon={X}
                      aria-label={t("linked.unlink", { title: article.title })}
                      title={t("linked.unlink", { title: article.title })}
                      onClick={() => unlink(article.id)}
                    />
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {suggestions.length > 0 && (
        <SectionCard title={t("suggestions.title")} meta={<AiBadge size="sm">{t("suggestions.period")}</AiBadge>}>
          <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id} className="flex items-center gap-3 py-2.5">
                <p className="min-w-0 flex-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {t.rich(`suggestions.${suggestion.kind}`, {
                    topic: suggestion.topic,
                    count: suggestion.kind === "draft" ? suggestion.closedIssues : 0,
                    department: suggestion.kind === "link" ? suggestion.article.department.name : "",
                    strong: (chunks) => <strong className="font-medium text-black dark:text-zinc-50">{chunks}</strong>,
                  })}
                </p>
                {suggestion.kind === "draft" ? (
                  <Button variant="secondary" size="sm" icon={Pencil}>
                    {t("suggestions.draftAction")}
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" icon={Link2} onClick={() => link(suggestion.article)}>
                    {t("suggestions.linkAction")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <SectionCard title={t("visibility.title")}>
        <SettingSelectRow
          id="project-knowledge-archived-articles"
          label={t("visibility.archivedArticles.label")}
          description={t("visibility.archivedArticles.description")}
          value={knowledge.archivedArticles}
          onChange={(archivedArticles) => change({ archivedArticles })}
          options={PROJECT_ARTICLE_DESTINATIONS.map((value) => ({ value, label: t(`visibility.archivedArticles.options.${value}`, { department }) }))}
        />
        <SettingSwitchRow
          id="project-knowledge-other-departments"
          label={t("visibility.otherDepartments.label")}
          description={t("visibility.otherDepartments.description")}
          checked={knowledge.membersSeeOtherDepartments}
          onChange={(membersSeeOtherDepartments) => change({ membersSeeOtherDepartments })}
        />
      </SectionCard>

      <LinkArticleModal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        articles={MOCK_ARTICLES.filter(({ id }) => !linkedIds.has(id))}
        onLink={(article) => {
          link(article)
          setLinkOpen(false)
        }}
      />
    </div>
  )
}

export default ProjectKnowledgeSettingsPage
