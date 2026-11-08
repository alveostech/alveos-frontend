"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { spaceHandler } from "./knowledge-api"
import { fromSpaceParam, toSpaceParam } from "./spaces"
import type { KnowledgeFolder, KnowledgeSpace } from "./types"

/**
 * Every folder of the given spaces, loaded in parallel — the space tree shows
 * them all at once. `folders` is `null` until the first load completes.
 */
export const useKnowledgeFolders = (organizationId: number, spaces: KnowledgeSpace[]) => {
  const [folders, setFolders] = useState<KnowledgeFolder[] | null>(null)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  // `spaces` is rebuilt on every render: key the effect on the spaces' params instead.
  const spacesKey = spaces.map(toSpaceParam).join(",")

  useEffect(() => {
    let cancelled = false
    const refs = spacesKey
      .split(",")
      .flatMap((param) => {
        const ref = fromSpaceParam(param)
        return ref ? [ref] : []
      })

    void Promise.resolve()
      .then(() => {
        setError(false)
        return Promise.all(
          refs.map((ref) =>
            client.knowledge.listKnowledgeFolders({ handler: spaceHandler(organizationId, ref) }),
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
