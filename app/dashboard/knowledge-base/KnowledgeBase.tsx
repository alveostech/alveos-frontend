"use client"

import { Info } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useKnowledgeSpaces } from "@/app/_lib/knowledge/use-knowledge-spaces"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { KnowledgeExplorer } from "@/app/_components/knowledge-explorer/KnowledgeExplorer"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"

export const KnowledgeBase = () => {
  const t = useTranslations("knowledgeBase")
  const { user, activeOrganizationId } = useSession()
  const { loading, membership, spaces } = useKnowledgeSpaces()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  return (
    <DashboardPage title={t("title")}>
      <div className="mb-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("intro")}</p>
        <p className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500">
          <Info size={14} className="shrink-0" aria-hidden="true" />
          {t("previewNotice")}
        </p>
      </div>

      {loading || activeOrganizationId === null ? (
        showLoadingSkeleton && <Skeleton count={6} />
      ) : (
        <KnowledgeExplorer
          organizationId={activeOrganizationId}
          spaces={spaces}
          membership={membership}
          author={user?.name ?? ""}
        />
      )}
    </DashboardPage>
  )
}
