"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Pencil } from "lucide-react"
import { useTranslations } from "next-intl"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { knowledgeApi } from "@/app/_lib/knowledge/knowledge-api"
import { useProjectKnowledgeSuggestions } from "@/app/_lib/knowledge/project-knowledge"
import { knowledgeArticleHref } from "@/app/_lib/knowledge/spaces"

type ProjectKnowledgeSuggestionsProps = {
  projectId: number
  /** Whether the user writes the project's space: suggestions are only for them. */
  enabled: boolean
}

/**
 * Articles Alveos suggests writing in a project's space, from closed issues
 * solved the same way that no article covers. Drafting one opens it in the
 * knowledge base, to finish and publish. Nothing shows when there are none.
 */
export const ProjectKnowledgeSuggestions = ({ projectId, enabled }: ProjectKnowledgeSuggestionsProps) => {
  const t = useTranslations("projectKnowledgeSuggestions")
  const router = useRouter()
  const suggestions = useProjectKnowledgeSuggestions(projectId, enabled)
  const [drafting, setDrafting] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)

  if (suggestions.length === 0) {
    return null
  }

  const draft = (issueId: number) => {
    setFailed(false)
    setDrafting(issueId)
    void knowledgeApi
      .draftArticleFromIssue(issueId, "PROJECT")
      .then((article) => router.push(knowledgeArticleHref(article)))
      .catch(() => {
        setFailed(true)
        setDrafting(null)
      })
  }

  return (
    <SectionCard title={t("title")} meta={<AiBadge size="sm">{t("period")}</AiBadge>}>
      {failed && <Callout tone="warning">{t("draftError")}</Callout>}
      <ul className="-my-2.5 divide-y divide-black/8 dark:divide-white/[.145]">
        {suggestions.map((suggestion) => (
          <li key={suggestion.issueId} className="flex items-center gap-3 py-2.5">
            <p className="min-w-0 flex-1 text-sm text-zinc-500 dark:text-zinc-400">
              {t.rich("draft", {
                topic: suggestion.topic,
                count: suggestion.closedIssues,
                strong: (chunks) => <strong className="font-medium text-black dark:text-zinc-50">{chunks}</strong>,
              })}
            </p>
            <Button
              variant="secondary"
              size="sm"
              icon={Pencil}
              loading={drafting === suggestion.issueId}
              onClick={() => draft(suggestion.issueId)}
            >
              {t("draftAction")}
            </Button>
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}
