"use client"

import {
  createContext,
  useContext,
  useEffect,
  useRef,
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
  /** Reloads the user and memberships, e.g. after the profile changed. */
  refresh: () => void
}

const STORAGE_KEY = "activeOrganizationId"

/** Where someone in no organization creates one (e.g. right after signing up). */
export const NEW_ORGANIZATION_HREF = "/dashboard/organizations/new"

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
  const [reloadKey, setReloadKey] = useState(0)
  // Only the first load shows the loading state; a refresh swaps the data in place.
  const loadedRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        if (!loadedRef.current) {
          setLoading(true)
        }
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
        // nothing to show outside an organization, except to the staff (their dashboard isn't in one)
        if (resolvedId === null && userData.role !== "STAFF" && !window.location.pathname.startsWith(NEW_ORGANIZATION_HREF)) {
          router.replace(NEW_ORGANIZATION_HREF)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
          loadedRef.current = true
        }
      })

    return () => {
      cancelled = true
    }
  }, [router, reloadKey])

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
        refresh: () => setReloadKey((key) => key + 1),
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
