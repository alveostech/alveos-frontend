"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"
import type { User, OrganizationMembership } from "@/app/_types/session"

type SessionContextValue = {
  loading: boolean
  user: User | null
  memberships: OrganizationMembership[]
  activeOrganizationId: number | null
  setActiveOrganizationId: (organizationId: number) => void
}

const STORAGE_KEY = "activeOrganizationId"

const SessionContext = createContext<SessionContextValue | null>(null)

const readStoredOrganizationId = (): number | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? Number(raw) : null
  } catch {
    return null
  }
}

const writeStoredOrganizationId = (organizationId: number): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(organizationId))
  } catch {
    // localStorage unavailable (private mode, etc.) — active org just won't persist.
  }
}

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)
  const [memberships, setMemberships] = useState<OrganizationMembership[]>([])
  const [activeOrganizationId, setActiveOrganizationIdState] = useState<
    number | null
  >(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        return client.auth.me({})
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }

        if (status !== 200) {
          router.push("/login")
          return
        }

        const { organizationUsers: userMemberships, ...userData } = data
        setUser(userData)
        setMemberships(userMemberships)

        const stored = readStoredOrganizationId()
        const isStoredValid = userMemberships.some(
          (m) => m.organizationId === stored,
        )
        const resolvedId = isStoredValid
          ? stored
          : (userMemberships[0]?.organizationId ?? null)

        setActiveOrganizationIdState(resolvedId)
        if (resolvedId !== null) {
          writeStoredOrganizationId(resolvedId)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [router])

  const setActiveOrganizationId = (organizationId: number) => {
    setActiveOrganizationIdState(organizationId)
    writeStoredOrganizationId(organizationId)
  }

  return (
    <SessionContext.Provider
      value={{
        loading,
        user,
        memberships,
        activeOrganizationId,
        setActiveOrganizationId,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export const useSession = (): SessionContextValue => {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error("useSession must be used within a SessionProvider")
  }
  return context
}
