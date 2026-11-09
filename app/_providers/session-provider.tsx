"use client"

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname, useRouter } from "next/navigation"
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
export const NEW_ORGANIZATION_HREF = "/organizations/new"

/**
 * Where someone in no organization may be: creating one, their profile, and for the staff their own dashboard
 * (it isn't in an organization). Everywhere else they're sent to create one; the staff to their dashboard.
 */
const allowedWithoutOrganization = (path: string, role: User["role"]) =>
  path.startsWith(NEW_ORGANIZATION_HREF)
  || path.startsWith("/dashboard/profile")
  || (role === "STAFF" && path.startsWith("/dashboard/staff"))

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
  const pathname = usePathname()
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

  // checked on every page, not only when the session loads: a page needing an organization never shows without one
  const mustCreateOrganization = !loading && user !== null && memberships.length === 0 && !allowedWithoutOrganization(pathname, user.role)
  useEffect(() => {
    if (mustCreateOrganization) {
      router.replace(user?.role === "STAFF" ? "/dashboard/staff" : NEW_ORGANIZATION_HREF)
    }
  }, [mustCreateOrganization, router, user?.role])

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
      {mustCreateOrganization ? null : children}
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
