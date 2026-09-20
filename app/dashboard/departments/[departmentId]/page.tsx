"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import type { DepartmentSchema, DepartmentUserPublicSchema } from "@/sdk/api"

// Accessible to department admins and organization admins only. The
// underlying API also allows any department/organization member to read
// this data (for a future team-directory view), so admin access is
// enforced here rather than by narrowing that shared endpoint.
const isAuthorized = (
  currentUserId: number,
  members: DepartmentUserPublicSchema[],
  organizationRole: string | undefined,
): boolean => {
  if (organizationRole === "ADMIN") {
    return true
  }
  return members.some(
    (member) => member.id === currentUserId && member.role === "ADMIN",
  )
}

const DepartmentPage = ({
  params,
}: PageProps<"/dashboard/departments/[departmentId]">) => {
  const { departmentId } = use(params)
  const targetDepartmentId = Number(departmentId)
  const router = useRouter()
  const { user, memberships } = useSession()

  const [loading, setLoading] = useState(true)
  const [denied, setDenied] = useState(false)
  const [department, setDepartment] = useState<DepartmentSchema | null>(null)
  const [members, setMembers] = useState<DepartmentUserPublicSchema[]>([])
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setDenied(false)
        return Promise.all([
          client.departments.getDepartment({
            handler: { targetDepartmentId },
          }),
          client.departments.listDepartmentUsers({
            handler: { targetDepartmentId },
          }),
        ])
      })
      .then(([departmentRes, membersRes]) => {
        if (cancelled) {
          return
        }
        if (departmentRes.status !== 200 || membersRes.status !== 200) {
          setDenied(true)
          return
        }
        setDepartment(departmentRes.data)
        setMembers(membersRes.data)
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [targetDepartmentId])

  const organizationRole = department
    ? memberships.find((m) => m.organizationId === department.organizationId)
        ?.role
    : undefined

  const authorized =
    !loading &&
    !denied &&
    user !== null &&
    department !== null &&
    isAuthorized(user.id, members, organizationRole)

  useEffect(() => {
    if (!loading && (denied || !authorized)) {
      router.replace("/dashboard")
    }
  }, [loading, denied, authorized, router])

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-2 bg-zinc-50 p-8 font-sans dark:bg-black">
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

  if (!authorized || department === null) {
    return null
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <header className="border-b border-black/8 px-8 py-4 dark:border-white/[.145]">
        <Link
          href="/dashboard/organization/departments"
          className="text-sm text-zinc-500 hover:text-black dark:hover:text-zinc-50"
        >
          ← Departments
        </Link>
        <h1 className="mt-1 text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
          {department.name}
        </h1>
      </header>

      <main className="flex-1 p-8">
        <h2 className="mb-4 text-sm font-medium text-zinc-500">Members</h2>

        {members.length === 0 ? (
          <p className="text-sm text-zinc-500">No members yet.</p>
        ) : (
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
              {members.map((member, index) => (
                <tr
                  key={`${member.id}-${index}`}
                  className="border-b border-black/8 last:border-0 dark:border-white/[.145]"
                >
                  <td className="py-2 pr-4 text-black dark:text-zinc-50">
                    {member.name}
                  </td>
                  <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                    {member.email}
                  </td>
                  <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                    {member.role}
                  </td>
                  <td className="py-2 pr-4">
                    <span
                      className={
                        member.blocked
                          ? "text-red-600 dark:text-red-400"
                          : "text-zinc-600 dark:text-zinc-400"
                      }
                    >
                      {member.blocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                    {new Date(member.creationTimestamp).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  )
}

export default DepartmentPage
