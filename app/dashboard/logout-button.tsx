"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"

export const LogoutButton = () => {
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    await client.auth.logout({})
    router.push("/login")
    router.refresh()
  }

  return (
    <button
      type="button"
      disabled={loggingOut}
      onClick={() => void handleLogout()}
      className="rounded border border-black/8 px-2.5 py-1.5 text-xs text-black disabled:opacity-50 dark:border-white/[.145] dark:text-zinc-50"
    >
      {loggingOut ? "Logging out..." : "Log out"}
    </button>
  )
}
