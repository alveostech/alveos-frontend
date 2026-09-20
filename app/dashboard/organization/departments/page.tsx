"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import type { DepartmentSchema } from "@/sdk/api"

const OrganizationDepartmentsPage = () => {
  const { activeOrganizationId } = useSession()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [departments, setDepartments] = useState<DepartmentSchema[]>([])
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
        return client.departments.listOrganizationDepartments({
          handler: { targetOrganizationId: activeOrganizationId },
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError("Failed to load departments.")
          return
        }
        setDepartments(data)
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

  if (departments.length === 0) {
    return <p className="text-sm text-zinc-500">No departments yet.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-black/8 text-zinc-500 dark:border-white/[.145]">
          <th className="py-2 pr-4 font-medium">Name</th>
          <th className="py-2 pr-4 font-medium">Created</th>
        </tr>
      </thead>
      <tbody>
        {departments.map((department) => (
          <tr
            key={department.id}
            className="border-b border-black/8 last:border-0 dark:border-white/[.145]"
          >
            <td className="py-2 pr-4">
              <Link
                href={`/dashboard/departments/${department.id}`}
                className="text-black hover:underline dark:text-zinc-50"
              >
                {department.name}
              </Link>
            </td>
            <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
              {new Date(department.creationTimestamp).toLocaleDateString()}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default OrganizationDepartmentsPage
