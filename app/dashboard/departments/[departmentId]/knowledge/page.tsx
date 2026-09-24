"use client"

import Link from "next/link"
import { ArrowRight, Globe } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { ORGANIZATION_SPACE_PARAM } from "@/app/_lib/knowledge/spaces"
import { KnowledgeExplorer } from "@/app/_components/knowledge-explorer/KnowledgeExplorer"
import { useDepartment } from "../department-context"

// The department's own space only: organization knowledge is managed from the
// knowledge base, linked under the tree.
const DepartmentKnowledgePage = () => {
  const t = useTranslations("department")
  const { user } = useSession()
  const { department, membership } = useDepartment()

  return (
    <KnowledgeExplorer
      organizationId={department.organizationId}
      spaces={[{ departmentId: department.id, name: department.name }]}
      membership={membership}
      author={user?.name ?? ""}
      treeFooter={
        <Link
          href={`/dashboard/knowledge-base?space=${ORGANIZATION_SPACE_PARAM}`}
          className="group flex items-center gap-2.5 rounded-lg border border-black/8 px-3 py-2.5 text-sm hover:bg-black/[.03] dark:border-white/[.145] dark:hover:bg-white/[.04]"
        >
          <Globe className="size-4 shrink-0 text-zinc-500" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{t("organizationKnowledge")}</span>
            <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
              {t("organizationKnowledgeHint")}
            </span>
          </span>
          <ArrowRight
            className="size-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      }
    />
  )
}

export default DepartmentKnowledgePage
