"use client"

import { useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import { ArrowRightLeft, Info } from "lucide-react"
import { NUMERIC_DATE } from "@/i18n/config"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { StatCard } from "@/app/_components/stat-card/StatCard"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { useMyStats } from "@/app/_lib/profile/use-my-stats"
import { useSession } from "@/app/_providers/session-provider"
import type { OrganizationMembership } from "@/app/_types/session"
import { MOCK_TICKET_STATS } from "./profile-data"
import { ProfileSettings } from "./ProfileSettings"

export const Profile = () => {
  const t = useTranslations("profile")
  const tRoles = useTranslations("common.roles")
  const format = useFormatter()
  const router = useRouter()
  const { loading, user, memberships, activeOrganizationId, setActiveOrganizationId } = useSession()
  const { stats, loading: statsLoading, error: statsError, reload: reloadStats } = useMyStats()

  const switchTo = (organizationId: number) => {
    setActiveOrganizationId(organizationId)
    router.push("/dashboard")
  }

  const organizationColumns: TableColumn<OrganizationMembership>[] = [
    {
      key: "name",
      header: t("organizations.columns.name"),
      accessor: (membership) => (
        <span className="font-medium text-black dark:text-zinc-50">{membership.organization.name}</span>
      ),
    },
    {
      key: "role",
      header: t("organizations.columns.role"),
      accessor: (membership) => (
        <Chip tone={membership.role === "ADMIN" ? "accent" : "default"}>{tRoles(membership.role)}</Chip>
      ),
    },
    {
      key: "departments",
      header: t("organizations.columns.departments"),
      accessor: (membership) =>
        membership.departmentUsers.length > 0
          ? membership.departmentUsers.map(({ department }) => department.name).join(", ")
          : "—",
    },
    {
      key: "actions",
      header: "",
      accessor: (membership) => (
        <div className="flex justify-end">
          {membership.organizationId === activeOrganizationId ? (
            <Chip tone="solid">{t("organizations.current")}</Chip>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              icon={ArrowRightLeft}
              onClick={() => switchTo(membership.organizationId)}
              aria-label={t("organizations.switchTo", { name: membership.organization.name })}
            >
              {t("organizations.switch")}
            </Button>
          )}
        </div>
      ),
    },
  ]

  const statValue = (value: number | undefined) => (value === undefined ? "—" : format.number(value))

  return (
    <DashboardPage title={t("title")}>
      <div className="flex flex-col gap-8">
        <header className="flex items-center gap-4">
          {loading || !user ? (
            <Skeleton className="size-14 rounded-full" />
          ) : (
            <Avatar name={user.name} color={user.avatarColor} size="2xl" decorative />
          )}
          <div className="min-w-0">
            {loading || !user ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56" />
              </div>
            ) : (
              <>
                <p className="truncate text-lg font-semibold text-black dark:text-zinc-50">{user.name}</p>
                <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">{user.email}</p>
              </>
            )}
          </div>
        </header>

        <section aria-labelledby="profile-stats-title" className="flex flex-col gap-3">
          <h2 id="profile-stats-title" className="text-sm font-semibold text-black dark:text-zinc-50">
            {t("stats.title")}
          </h2>
          {statsError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {t("stats.loadError")}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={t("stats.organizations")} value={statValue(stats?.organizations)} loading={statsLoading} />
            <StatCard label={t("stats.departments")} value={statValue(stats?.departments)} loading={statsLoading} />
            <StatCard
              label={t("stats.knowledgeItems")}
              value={statValue(stats?.knowledgeItems)}
              footnote={t("stats.knowledgeItemsHint")}
              loading={statsLoading}
            />
            <StatCard
              label={t("stats.memberSince")}
              value={stats ? format.dateTime(new Date(stats.memberSince), NUMERIC_DATE) : "—"}
              loading={statsLoading}
            />
          </div>
        </section>

        <section aria-labelledby="profile-tickets-title" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="profile-tickets-title" className="text-sm font-semibold text-black dark:text-zinc-50">
              {t("tickets.title")}
            </h2>
            <Chip>{t("tickets.preview")}</Chip>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label={t("tickets.resolved")}
              value={format.number(MOCK_TICKET_STATS.resolved)}
              delta={t("tickets.change", { count: MOCK_TICKET_STATS.resolvedChange })}
              footnote={t("tickets.resolvedHint")}
            />
            <StatCard
              label={t("tickets.firstResponse")}
              value={t("tickets.minutes", { count: MOCK_TICKET_STATS.firstResponseMinutes })}
              footnote={t("tickets.firstResponseHint")}
            />
            <StatCard
              label={t("tickets.satisfaction")}
              value={format.number(MOCK_TICKET_STATS.satisfaction, { style: "percent" })}
              footnote={t("tickets.satisfactionHint")}
            />
          </div>
          <p className="flex items-center gap-2 text-xs text-zinc-500">
            <Info size={14} className="shrink-0" aria-hidden="true" />
            {t("tickets.previewNotice")}
          </p>
        </section>

        <section aria-labelledby="profile-organizations-title" className="flex flex-col gap-3">
          <div>
            <h2 id="profile-organizations-title" className="text-sm font-semibold text-black dark:text-zinc-50">
              {t("organizations.title")}
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t("organizations.description")}</p>
          </div>
          <Table
            columns={organizationColumns}
            data={memberships}
            rowKey={(membership) => membership.organizationId}
            loading={loading}
            emptyMessage={t("organizations.empty")}
          />
        </section>

        <section aria-labelledby="profile-settings-title" className="flex flex-col gap-3">
          <h2 id="profile-settings-title" className="text-sm font-semibold text-black dark:text-zinc-50">
            {t("settings.title")}
          </h2>
          <ProfileSettings activeSessions={stats?.activeSessions ?? null} onSessionsEnded={reloadStats} />
        </section>
      </div>
    </DashboardPage>
  )
}
