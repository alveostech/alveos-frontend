"use client"

import { useEffect, useState } from "react"
import { MoreHorizontal, Plus, Send, UserMinus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { StaffMemberSchema } from "@/sdk/api"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Chip } from "@/app/_components/chip/Chip"
import { UserIdentity } from "@/app/_components/user-identity/UserIdentity"
import { MemberStatus } from "@/app/_components/member-status/MemberStatus"
import { Menu } from "@/app/_components/menu/Menu"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { InviteStaffModal } from "@/app/_components/invite-staff-modal/InviteStaffModal"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { Button } from "@/app/_components/button/Button"

type ListStaffSorter = Parameters<typeof client.staff.listStaff>[0]["sorter"]

/** The Alveos staff: invite, resend a pending invite, take someone off the staff. */
const StaffTeamPage = () => {
  const t = useTranslations("staff.team")
  const tMembers = useTranslations("members")
  const format = useFormatter()
  const { user: currentUser } = useSession()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [staff, setStaff] = useState<StaffMemberSchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [revoking, setRevoking] = useState<StaffMemberSchema | null>(null)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState(false)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.staff.listStaff({ page, sorter: (sorter ?? undefined) as ListStaffSorter })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setStaff(data.items)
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
  }, [page, sorter, reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  const runAction = (request: () => Promise<{ status: number }>, onDone: () => void) => {
    setActionLoading(true)
    setActionError(false)
    void request()
      .then(({ status }) => {
        if (status !== 200) {
          setActionError(true)
          return
        }
        onDone()
        reload()
      })
      .catch(() => setActionError(true))
      .finally(() => setActionLoading(false))
  }

  const openRevoke = (member: StaffMemberSchema) => {
    setRevoking(member)
    setActionError(false)
    setRevokeOpen(true)
  }

  const confirmRevoke = () => {
    if (!revoking) {
      return
    }
    runAction(() => client.staff.revokeStaff({ userId: revoking.id }), () => setRevokeOpen(false))
  }

  const resendInvite = (member: StaffMemberSchema) => {
    runAction(
      () => client.staff.resendStaffInvite({ userId: member.id }),
      () => showToast(t("inviteResent", { email: member.email })),
    )
  }

  // a pending invite is withdrawn, a completed account is taken off the staff: the modal says which
  const revokeKind = revoking?.accountCompleted === false ? "withdraw" : "revoke"

  const columns: TableColumn<StaffMemberSchema>[] = [
    {
      key: "name",
      header: t("columns.person"),
      sortable: true,
      accessor: (member) => (
        <UserIdentity
          name={member.name}
          email={member.email}
          avatarColor={member.avatarColor}
          badge={member.id === currentUser?.id && <Chip>{t("you")}</Chip>}
        />
      ),
    },
    {
      key: "status",
      header: tMembers("columns.status"),
      accessor: (member) => <MemberStatus blocked={member.blocked} accountCompleted={member.accountCompleted} />,
    },
    {
      key: "creationTimestamp",
      header: t("columns.since"),
      sortable: true,
      accessor: (member) => format.dateTime(new Date(member.creationTimestamp), NUMERIC_DATE),
    },
    {
      key: "actions",
      header: "",
      accessor: (member) => (
        <Menu
          id={`staff-actions-${member.id}`}
          align="end"
          trigger={{
            variant: "ghost",
            size: "sm",
            square: true,
            icon: MoreHorizontal,
            "aria-label": t("actions.label", { name: member.name }),
          }}
          items={
            member.accountCompleted
              ? [
                  // you can't take yourself off the staff (the API refuses it too)
                  { id: "revoke", label: t("actions.revoke"), icon: UserMinus, danger: true, disabled: member.id === currentUser?.id, onSelect: () => openRevoke(member) },
                ]
              : [
                  { id: "resend", label: t("actions.resendInvite"), icon: Send, onSelect: () => resendInvite(member) },
                  { id: "withdraw", label: t("actions.withdrawInvite"), icon: UserMinus, danger: true, onSelect: () => openRevoke(member) },
                ]
          }
        />
      ),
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
        <Button size="sm" icon={Plus} onClick={() => setInviteOpen(true)} className="ml-auto">
          {t("invite")}
        </Button>
      </div>
      {/* a failed resend has no modal to show it in */}
      {actionError && !revokeOpen && (
        <p className="mb-3 text-sm text-red-600 dark:text-red-400">{t("actionError")}</p>
      )}
      <Table
        columns={columns}
        data={staff}
        rowKey={(member) => member.id}
        sorter={sorter as TableSorter | undefined}
        onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
        pagination={pagination ?? undefined}
        onPageChange={(nextPage) => setQueryState({ page: nextPage })}
        emptyMessage={t("empty")}
        loading={showLoadingSkeleton}
      />
      <ConfirmModal
        open={revokeOpen}
        onClose={() => setRevokeOpen(false)}
        onConfirm={confirmRevoke}
        title={revoking ? t(`${revokeKind}Modal.title`, { name: revoking.name }) : ""}
        confirmLabel={t(`${revokeKind}Modal.confirm`)}
        confirmIcon={UserMinus}
        variant="danger"
        loading={actionLoading}
        error={actionError ? t("actionError") : undefined}
      >
        <p>{t(`${revokeKind}Modal.body`)}</p>
      </ConfirmModal>
      <InviteStaffModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={({ status, email }) => {
          reload()
          showToast(status === "INVITED" ? t("inviteSent", { email }) : t("staffAdded", { email }))
        }}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}

export default StaffTeamPage
