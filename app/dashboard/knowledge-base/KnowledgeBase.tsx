"use client"

import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useKnowledgeSpaces } from "@/app/_lib/knowledge/use-knowledge-spaces"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { KnowledgeExplorer } from "@/app/_components/knowledge-explorer/KnowledgeExplorer"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"

export const KnowledgeBase = () => {
  const t = useTranslations("knowledgeBase")
  const { activeOrganizationId } = useSession()
  const { loading, membership, spaces } = useKnowledgeSpaces()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  return (
    <DashboardPage title={t("title")} fillViewport>
      <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">{t("intro")}</p>

      {loading || activeOrganizationId === null ? (
        showLoadingSkeleton && <Skeleton count={6} />
      ) : (
        <KnowledgeExplorer
          organizationId={activeOrganizationId}
          spaces={spaces}
          membership={membership}
          fill
        />
      )}
    </DashboardPage>
  )
}
