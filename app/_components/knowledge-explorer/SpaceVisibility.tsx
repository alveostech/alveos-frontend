"use client"

import { FolderKanban, Globe, Lock } from "lucide-react"
import { useTranslations } from "next-intl"
import { spaceKind } from "@/app/_lib/knowledge/spaces"
import type { KnowledgeSpaceRef } from "@/app/_lib/knowledge/types"

const SPACE_ICONS = { organization: Globe, department: Lock, project: FolderKanban } as const

/** Icon for a space: a globe for the organization, a lock for departments, a board for projects. */
export const spaceIcon = (space: KnowledgeSpaceRef) => SPACE_ICONS[spaceKind(space)]

export const SpaceIcon = ({
  space,
  className,
}: {
  space: KnowledgeSpaceRef
  className?: string
}) => {
  const kind = spaceKind(space)
  return kind === "organization" ? (
    <Globe className={className} aria-hidden="true" />
  ) : kind === "department" ? (
    <Lock className={className} aria-hidden="true" />
  ) : (
    <FolderKanban className={className} aria-hidden="true" />
  )
}

/**
 * States who can see a space's content — the one place that wording lives,
 * so the explorer banner and every create/edit dialog say the same thing.
 */
export const SpaceVisibility = ({ space }: { space: KnowledgeSpaceRef & { name: string } }) => {
  const t = useTranslations("knowledgeExplorer.visibility")

  return (
    <span className="inline-flex items-center gap-1.5">
      <SpaceIcon space={space} className="size-3.5 shrink-0" />
      {t(spaceKind(space), { name: space.name })}
    </span>
  )
}
