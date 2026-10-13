"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"

export type MyStats = Awaited<ReturnType<typeof client.users.getMyStats>>["data"]

/** The current user's stats, across every organization they belong to. */
export const useMyStats = () => {
  const [stats, setStats] = useState<MyStats | null>(null)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    void client.users
      .getMyStats({})
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setError(false)
        setStats(data)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  return {
    stats,
    loading: stats === null && !error,
    error,
    reload: () => setReloadKey((key) => key + 1),
  }
}
