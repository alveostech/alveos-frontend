import { useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"

const storageKey = (userId: number) => `alvyAutoCreateTickets:${userId}`

const readStored = (userId: number): boolean => {
  try {
    return window.localStorage.getItem(storageKey(userId)) !== "false"
  } catch {
    return true
  }
}

const writeStored = (userId: number, enabled: boolean): void => {
  try {
    window.localStorage.setItem(storageKey(userId), String(enabled))
  } catch {
    // localStorage unavailable (private mode, etc.) — the choice just won't persist.
  }
}

/** Whether Alvy creates tickets by itself or proposes them, per user. Only in this browser until the API stores it. */
export const useAutoCreateTickets = () => {
  const { user } = useSession()
  const userId = user?.id
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    if (userId !== undefined) {
      // Synced post-mount: the server render has no access to localStorage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEnabled(readStored(userId))
    }
  }, [userId])

  const change = (next: boolean) => {
    setEnabled(next)
    if (userId !== undefined) {
      writeStored(userId, next)
    }
  }

  return { enabled, change }
}
