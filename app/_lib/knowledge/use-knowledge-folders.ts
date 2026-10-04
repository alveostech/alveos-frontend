"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { spaceHandler } from "./knowledge-api"
import type { KnowledgeFolder, KnowledgeSpace } from "./types"

/**
 * Every folder of the given spaces, loaded in parallel — the space tree shows
 * them all at once. `folders` is `null` until the first load completes.
 */
export const useKnowledgeFolders = (organizationId: number, spaces: KnowledgeSpace[]) => {
  const [folders, setFolders] = useState<KnowledgeFolder[] | null>(null)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  // `spaces` is rebuilt on every render: key the effect on the department ids instead.
  // `String()` keeps the organization space: `join` alone would turn its `null` into "".
  const spacesKey = spaces.map((space) => String(space.departmentId)).join(",")

  useEffect(() => {
    let cancelled = false
    const departmentIds = spacesKey
      .split(",")
      .filter((value) => value !== "")
      .map((value) => (value === "null" ? null : Number(value)))

    void Promise.resolve()
      .then(() => {
        setError(false)
        return Promise.all(
          departmentIds.map((departmentId) =>
            client.knowledge.listKnowledgeFolders({ handler: spaceHandler(organizationId, { departmentId }) }),
          ),
        )
      })
      .then((responses) => {
        if (cancelled) {
          return
        }
        if (responses.some(({ status }) => status !== 200)) {
          setError(true)
          return
        }
        setFolders(responses.flatMap(({ data }) => data))
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [organizationId, spacesKey, reloadKey])

  return {
    folders,
    error,
    reload: () => setReloadKey((key) => key + 1),
  }
}
