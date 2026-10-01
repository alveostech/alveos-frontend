"use client"

import { useTranslations } from "next-intl"
import { ISSUE_TEMPLATES, type IssueTemplateId } from "@/app/_lib/issues/types"

export type IssueTemplate = {
  id: IssueTemplateId
  name: string
  /** Markdown the description starts with. */
  body: string
  /** Checklist items added when the issue has none yet. */
  tasks: string[]
}

/** The description templates (Bug, Feature, Task), translated. */
export const useIssueTemplates = (): IssueTemplate[] => {
  const t = useTranslations("issueTemplates")
  return ISSUE_TEMPLATES.map((id) => ({
    id,
    name: t(`${id}.name`),
    body: t(`${id}.body`),
    tasks:
      id === "feature"
        ? [t("feature.tasks.criteria"), t("feature.tasks.design"), t("feature.tasks.development"), t("feature.tasks.test")]
        : [],
  }))
}
