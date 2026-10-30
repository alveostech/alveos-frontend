"use client"

import { useEffect, useState } from "react"
import type { TablePagination } from "@/app/_components/table/Table"
import client from "@/sdk/client"
import { toProjectMember } from "./projects-api"
import type { ProjectMember } from "./types"

const PAGE_SIZE = 20

type ProjectMembersQuery = { page: number, sorter?: string, search: string }

/** One page of a project's members, searched on the server; `version` loads it again after a change. */
export const useProjectMembers = (projectId: number, { page, sorter, search }: ProjectMembersQuery, version: number) => {
  const [result, setResult] = useState<{ members: ProjectMember[], pagination: TablePagination } | null>(null)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const query = search.trim()

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        return client.projects.listProjectMembers({
          handler: { targetProjectId: projectId },
          page,
          nItems: PAGE_SIZE,
          sorter: sorter === "-name" ? "-name" : "name",
          filters: query ? [{ field: "person", operator: "CONTAINS", values: [query] }] : [],
        })
      })
      .then(({ status, data }) => (status === 200 ? data : null))
      .catch(() => null)
      .then((data) => {
        if (cancelled) {
          return
        }
        setLoading(false)
        setError(data === null)
        if (data) {
          setResult({ members: data.items.map(toProjectMember), pagination: data.pagination })
        }
      })

    return () => {
      cancelled = true
    }
  }, [projectId, page, sorter, query, version])

  return { members: result?.members ?? null, pagination: result?.pagination ?? null, loading, error }
}
