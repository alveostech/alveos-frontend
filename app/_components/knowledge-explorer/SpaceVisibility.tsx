"use client"

import { Globe, Lock } from "lucide-react"
import { useTranslations } from "next-intl"
import type { KnowledgeSpace } from "@/app/_lib/knowledge/types"

/** Icon for a space: a globe for the organization, a lock for departments. */
export const spaceIcon = (space: KnowledgeSpace) =>
  space.departmentId === null ? Globe : Lock

export const SpaceIcon = ({
  space,
  className,
}: {
  space: KnowledgeSpace
  className?: string
}) =>
  space.departmentId === null ? (
    <Globe className={className} aria-hidden="true" />
  ) : (
    <Lock className={className} aria-hidden="true" />
  )

/**
 * States who can see a space's content — the one place that wording lives,
 * so the explorer banner and every create/edit dialog say the same thing.
 */
export const SpaceVisibility = ({ space }: { space: KnowledgeSpace }) => {
  const t = useTranslations("knowledgeExplorer.visibility")

  return (
    <span className="inline-flex items-center gap-1.5">
      <SpaceIcon space={space} className="size-3.5 shrink-0" />
      {space.departmentId === null
        ? t("organization", { name: space.name })
        : t("department", { name: space.name })}
    </span>
  )
}
