"use client"

import { useEffect, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { StaffAuditEntrySchema } from "@/sdk/api"
import { NUMERIC_DATE_TIME } from "@/i18n/config"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Select } from "@/app/_components/input/Select"

// as the API's STAFF_AUDIT_ACTION; each has its label under staff.audit.actions
const ACTIONS = [
  "STAFF_INVITED",
  "STAFF_INVITE_RESENT",
  "STAFF_REVOKED",
  "AI_MODEL_PRICE_SET",
  "USER_BLOCKED",
  "USER_UNBLOCKED",
  "ORGANIZATION_BLOCKED",
  "ORGANIZATION_UNBLOCKED",
  "AI_PROMPT_DRAFT_SAVED",
  "AI_PROMPT_ACTIVATED",
  "AI_PROMPT_RESET",
  "CREDIT_PLAN_SET",
  "CREDITS_GRANTED",
] as const
type AuditAction = (typeof ACTIONS)[number]
const ANY = "any"

/** What an entry was about: the account or organization, or the email it kept once the account is gone. */
const targetOf = (entry: StaffAuditEntrySchema) => {
  if (entry.targetUser) {
    return { primary: entry.targetUser.name, secondary: entry.targetUser.email }
  }
  if (entry.targetOrganization) {
    return { primary: entry.targetOrganization.name, secondary: null }
  }
  const email = typeof entry.details.email === "string" ? entry.details.email : null
  return email ? { primary: email, secondary: null } : null
}

/** Who on the staff did what, newest first. */
const StaffAuditPage = () => {
  const t = useTranslations("staff.audit")
  const format = useFormatter()
  const [{ page }, setQueryState] = useTableQueryState()
  const [action, setAction] = useState<AuditAction | typeof ANY>(ANY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [entries, setEntries] = useState<StaffAuditEntrySchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.staff.listStaffAuditLog({
          page,
          filters: action === ANY ? [] : [{ field: "action", operator: "IS_ANY_OF", values: [action] }],
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setEntries(data.items)
        setPagination(data.pagination)
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [page, action])

  const columns: TableColumn<StaffAuditEntrySchema>[] = [
    {
      key: "creationTimestamp",
      header: t("columns.when"),
      accessor: (entry) => (
        <span className="whitespace-nowrap tabular-nums">{format.dateTime(new Date(entry.creationTimestamp), NUMERIC_DATE_TIME)}</span>
      ),
    },
    {
      key: "actor",
      header: t("columns.who"),
      // null once the staff member's account is deleted
      accessor: (entry) => entry.actor?.name ?? <span className="text-zinc-500">{t("deletedAccount")}</span>,
    },
    {
      key: "action",
      header: t("columns.action"),
      accessor: (entry) => t(`actions.${entry.action}`),
    },
    {
      key: "target",
      header: t("columns.target"),
      accessor: (entry) => {
        const target = targetOf(entry)
        if (!target) {
          return <span className="text-zinc-500">—</span>
        }
        return (
          <div className="flex min-w-0 flex-col">
            <span className="truncate">{target.primary}</span>
            {target.secondary && <span className="truncate text-xs text-zinc-500">{target.secondary}</span>}
          </div>
        )
      },
    },
  ]

  if (loading && pagination === null) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-64">
          <Select
            id="staff-audit-action-filter"
            size="sm"
            prefix={t("toolbar.actionPrefix")}
            value={action}
            onChange={(value) => {
              setAction(value as AuditAction | typeof ANY)
              setQueryState({ page: 1 })
            }}
            options={[
              { value: ANY, label: t("toolbar.any") },
              ...ACTIONS.map((value) => ({ value, label: t(`actions.${value}`) })),
            ]}
          />
        </div>
      </div>
      <Table
        columns={columns}
        data={entries}
        rowKey={(entry) => entry.id}
        pagination={pagination ?? undefined}
        onPageChange={(nextPage) => setQueryState({ page: nextPage })}
        emptyMessage={t("empty")}
        loading={showLoadingSkeleton}
      />
    </>
  )
}

export default StaffAuditPage
