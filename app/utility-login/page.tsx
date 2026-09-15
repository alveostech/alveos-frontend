"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"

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

export default function UtilityLoginPage() {
  const router = useRouter()

  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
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
          pagination: { page: number; totalPages: number }
        }
        setUsers(result.items)
        setTotalPages(result.pagination.totalPages)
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
    () => [...organizations].sort((a, b) => a.name.localeCompare(b.name)),
    [organizations],
  )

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
          <input
            type="search"
            placeholder="Search by name or email"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="min-w-56 flex-1 rounded border border-black/8 bg-white px-3 py-2 text-sm text-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50"
          />

          <select
            value={organizationId}
            onChange={(e) => {
              setOrganizationId(e.target.value ? Number(e.target.value) : "")
              setPage(1)
            }}
            className="rounded border border-black/8 bg-white px-3 py-2 text-sm text-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50"
          >
            <option value="">All organizations</option>
            {organizationOptions.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>

          <select
            value={organizationRole}
            onChange={(e) => {
              setOrganizationRole(e.target.value as "" | "ADMIN" | "MEMBER")
              setPage(1)
            }}
            className="rounded border border-black/8 bg-white px-3 py-2 text-sm text-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50"
          >
            <option value="">Admin or member</option>
            <option value="ADMIN">Admin only</option>
            <option value="MEMBER">Member only</option>
          </select>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        <div className="overflow-x-auto rounded border border-black/8 dark:border-white/[.145]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/8 text-zinc-600 dark:border-white/[.145] dark:text-zinc-400">
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Organizations</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className={`border-b border-black/8 last:border-0 dark:border-white/[.145] ${
                    user.blocked ? "opacity-50" : ""
                  }`}
                >
                  <td className="px-3 py-2 text-black dark:text-zinc-50">
                    {user.name}
                  </td>
                  <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                    {user.email}
                  </td>
                  <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                    {user.role}
                  </td>
                  <td className="px-3 py-2">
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
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={user.blocked || loginAsId === user.id}
                      onClick={() => void handleLoginAs(user.id)}
                      className="w-24 rounded bg-black px-3 py-1 text-xs font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
                    >
                      {loginAsId === user.id ? "Logging in..." : "Login as"}
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-6 text-center text-zinc-500"
                  >
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-black/8 px-3 py-1 disabled:opacity-50 dark:border-white/[.145]"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-black/8 px-3 py-1 disabled:opacity-50 dark:border-white/[.145]"
            >
              Next
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
