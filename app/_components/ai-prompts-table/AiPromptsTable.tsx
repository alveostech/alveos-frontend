"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { type AiPromptItem, promptHref } from "@/app/_lib/staff/ai-prompts"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Chip } from "@/app/_components/chip/Chip"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Table, type TableColumn } from "@/app/_components/table/Table"

type AiPromptsTableProps = {
  /** That organization's prompts: its own versions over the global ones. Without it, the global prompts. */
  organizationId?: number
}

/** Every system prompt in a scope, where each comes from (default, global, the organization's); a row opens it. */
export const AiPromptsTable = ({ organizationId }: AiPromptsTableProps) => {
  const t = useTranslations("aiPromptsTable")
  const tPrompts = useTranslations("aiPrompts")
  const format = useFormatter()
  const router = useRouter()
  const [prompts, setPrompts] = useState<AiPromptItem[] | null>(null)
  const [error, setError] = useState(false)
  const showLoadingSkeleton = useDelayedFlag(prompts === null && !error, 1000)

  useEffect(() => {
    let cancelled = false
    void client.staff.listAiPrompts({ organizationId })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setPrompts(data.items)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [organizationId])

  const columns: TableColumn<AiPromptItem>[] = [
    {
      key: "prompt",
      header: t("columns.prompt"),
      accessor: (prompt) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-medium">{tPrompts(`${prompt.promptKey}.name`)}</span>
          <span className="truncate text-xs text-fg-muted">{tPrompts(`${prompt.promptKey}.description`)}</span>
        </div>
      ),
    },
    {
      key: "source",
      header: t("columns.source"),
      accessor: (prompt) => (
        <span className="flex flex-wrap items-center gap-1">
          <Chip tone={prompt.source === "DEFAULT" ? "default" : "accent"}>{t(`sources.${prompt.source}`)}</Chip>
          {prompt.globalChanged && <Chip tone="warning">{t("globalChanged")}</Chip>}
        </span>
      ),
    },
    {
      key: "changed",
      header: t("columns.changed"),
      accessor: (prompt) => {
        const version = organizationId === undefined ? prompt.global : prompt.organization ?? prompt.global
        if (!version?.activatedAt) {
          return <span className="text-fg-subtle">—</span>
        }
        return (
          <div className="flex flex-col">
            <span className="whitespace-nowrap tabular-nums">{format.dateTime(new Date(version.activatedAt), NUMERIC_DATE)}</span>
            <span className="text-xs text-fg-muted">{version.author?.name ?? t("deletedAccount")}</span>
          </div>
        )
      },
    },
  ]

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }
  if (!prompts) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  return (
    <Table
      columns={columns}
      data={prompts}
      rowKey={(prompt) => prompt.promptKey}
      onRowClick={(prompt) => router.push(promptHref(prompt.promptKey, organizationId))}
    />
  )
}
