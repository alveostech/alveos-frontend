"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Button } from "@/app/_components/button/Button"
import { Table, TableColumn, TablePagination } from "@/app/_components/table/Table"

type Organization = {
  id: number
  name: string
}

type OrganizationUser = {
  id: number
  organizationId: number
  role: "ADMIN" | "MEMBER"
  organization: Organization
}

type User = {
  id: number
  name: string
  email: string
  role: "CUSTOMER" | "STAFF"
  blocked: boolean
  organizationUsers: OrganizationUser[]
}

const DEBOUNCE_MS = 300

const ORGANIZATION_ROLE_OPTIONS = [
  { value: "", label: "Admin or member" },
  { value: "ADMIN", label: "Admin only" },
  { value: "MEMBER", label: "Member only" },
]

export default function UtilityLoginPage() {
  const router = useRouter()

  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [loginAsId, setLoginAsId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [organizationId, setOrganizationId] = useState<number | "">("")
  const [organizationRole, setOrganizationRole] = useState<
    "" | "ADMIN" | "MEMBER"
  >("")

  useEffect(() => {
    if (loginAsId !== null) {
      return
    }
    const timeout = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [searchInput, loginAsId])

  useEffect(() => {
    void client.internal.internalListOrganizations({}).then(({ data }) => {
      setOrganizations(data as Organization[])
    })
  }, [])

  useEffect(() => {
    let cancelled = false

    // setLoading/setError are deferred past a microtask so they don't run
    // synchronously in the effect body (react-hooks/set-state-in-effect).
    void Promise.resolve()
      .then(() => {
        if (cancelled) {
          return undefined
        }
        setLoading(true)
        setError(null)

        return client.internal.internalListUsers({
          page,
          ...(search ? { search } : {}),
          ...(organizationId ? { organizationId } : {}),
          ...(organizationRole ? { organizationRole } : {}),
        })
      })
      .then((response) => {
        if (cancelled || !response) {
          return
        }
        const { status, data } = response
        if (status !== 200) {
          setError("Failed to load users")
          return
        }
        const result = data as {
          items: User[]
          pagination: { page: number; totalPages: number; totalItems: number; nItems: number }
        }
        setUsers(result.items)
        setPagination(result.pagination)
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [page, search, organizationId, organizationRole])

  const handleLoginAs = async (userId: number) => {
    setLoginAsId(userId)
    setError(null)

    const { status, data } = await client.internal.internalLoginAsUser({
      userId,
    })

    if (status !== 200) {
      setLoginAsId(null)
      const message = (data as { message?: string }).message
      setError(message ?? "Failed to log in as user")
      return
    }

    const next = new URLSearchParams(window.location.search).get("next")
    router.push(next && next.startsWith("/") ? next : "/dashboard")
    router.refresh()
  }

  const organizationOptions = useMemo(
    () => [
      { value: "", label: "All organizations" },
      ...[...organizations]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((org) => ({ value: String(org.id), label: org.name })),
    ],
    [organizations],
  )

  const columns: TableColumn<User>[] = [
    { key: "name", header: "Name", accessor: (user) => user.name },
    { key: "email", header: "Email", accessor: (user) => user.email },
    { key: "role", header: "Role", accessor: (user) => user.role },
    {
      key: "organizations",
      header: "Organizations",
      accessor: (user) => (
        <div className="flex flex-wrap gap-1">
          {(user.organizationUsers ?? []).map((orgUser) => (
            <span
              key={orgUser.id}
              className="rounded bg-black/5 px-2 py-0.5 text-xs text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
            >
              {orgUser.organization.name} · {orgUser.role}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      accessor: (user) => (
        <Button
          size="sm"
          className={"min-w-25"}
          disabled={user.blocked}
          loading={loginAsId === user.id}
          onClick={() => void handleLoginAs(user.id)}
        >
          {loginAsId === user.id ? "Logging in..." : "Login as"}
        </Button>
      ),
    },
  ]

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-4xl flex-col gap-6 py-16 px-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Utility login
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Dev-only: browse users and log in as any of them without a password.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Input
            id="search"
            type="search"
            placeholder="Search by name or email"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="min-w-56 flex-1"
          />

          <Select
            id="organization"
            value={String(organizationId)}
            onChange={(value) => {
              setOrganizationId(value ? Number(value) : "")
              setPage(1)
            }}
            options={organizationOptions}
          />

          <Select
            id="organization-role"
            value={organizationRole}
            onChange={(value) => {
              setOrganizationRole(value as "" | "ADMIN" | "MEMBER")
              setPage(1)
            }}
            options={ORGANIZATION_ROLE_OPTIONS}
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        <Table
          columns={columns}
          data={users}
          rowKey={(user) => user.id}
          pagination={pagination ?? undefined}
          onPageChange={setPage}
          emptyMessage="No users found."
          loading={loading}
        />
      </main>
    </div>
  )
}
