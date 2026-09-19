"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

const OrganizationUsersPage = () => {
  const { activeOrganizationId } = useSession()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [users, setUsers] = useState<OrganizationUserPublicSchema[]>([])
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(null)
        return client.organizations.listOrganizationUsers({
          handler: { targetOrganizationId: activeOrganizationId },
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError("Failed to load users.")
          return
        }
        setUsers(data)
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrganizationId])

  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        {showLoadingSkeleton &&
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-10 animate-pulse rounded bg-black/5 dark:bg-white/10"
            />
          ))}
      </div>
    )
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
  }

  if (users.length === 0) {
    return <p className="text-sm text-zinc-500">No users yet.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-black/8 text-zinc-500 dark:border-white/[.145]">
          <th className="py-2 pr-4 font-medium">Name</th>
          <th className="py-2 pr-4 font-medium">Email</th>
          <th className="py-2 pr-4 font-medium">Role</th>
          <th className="py-2 pr-4 font-medium">Status</th>
          <th className="py-2 pr-4 font-medium">Joined</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr
            key={user.id}
            className="border-b border-black/8 last:border-0 dark:border-white/[.145]"
          >
            <td className="py-2 pr-4 text-black dark:text-zinc-50">
              {user.name}
            </td>
            <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
              {user.email}
            </td>
            <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
              {user.role}
            </td>
            <td className="py-2 pr-4">
              <span
                className={
                  user.blocked
                    ? "text-red-600 dark:text-red-400"
                    : "text-zinc-600 dark:text-zinc-400"
                }
              >
                {user.blocked ? "Blocked" : "Active"}
              </span>
            </td>
            <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
              {new Date(user.creationTimestamp).toLocaleDateString()}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default OrganizationUsersPage
