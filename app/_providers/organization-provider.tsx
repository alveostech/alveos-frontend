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

type Organization = {
  id: number
  name: string
}

type OrganizationMembership = {
  organizationId: number
  role: "ADMIN" | "MEMBER"
  organization: Organization
}

type OrganizationContextValue = {
  loading: boolean
  memberships: OrganizationMembership[]
  activeOrganizationId: number | null
  setActiveOrganizationId: (organizationId: number) => void
}

const STORAGE_KEY = "activeOrganizationId"

const OrganizationContext = createContext<OrganizationContextValue | null>(null)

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

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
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

        const userMemberships = data.organizationUsers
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
    <OrganizationContext.Provider
      value={{
        loading,
        memberships,
        activeOrganizationId,
        setActiveOrganizationId,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  )
}

export function useOrganization(): OrganizationContextValue {
  const context = useContext(OrganizationContext)
  if (!context) {
    throw new Error(
      "useOrganization must be used within an OrganizationProvider",
    )
  }
  return context
}
