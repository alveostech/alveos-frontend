"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"

export const OrganizationSwitcher = () => {
  const {
    loading,
    memberships,
    activeOrganizationId,
    setActiveOrganizationId,
  } = useSession()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  if (loading) {
    return (
      <div
        className={`h-7 w-36 rounded ${
          showLoadingSkeleton ? "animate-pulse bg-black/5 dark:bg-white/10" : ""
        }`}
      />
    )
  }

  const active = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )

  if (!active) {
    return <p className="text-sm text-zinc-500">No organization</p>
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded border border-black/8 bg-white px-2.5 py-1.5 text-xs text-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50"
      >
        <span className="font-medium">{active.organization.name}</span>
        <span className="text-[11px] text-zinc-500">{active.role}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-1 w-56 rounded border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black">
          {memberships.map((m) => (
            <button
              key={m.organizationId}
              type="button"
              onClick={() => {
                setActiveOrganizationId(m.organizationId)
                setOpen(false)
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
                m.organizationId === activeOrganizationId
                  ? "text-black dark:text-zinc-50"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <span>{m.organization.name}</span>
              <span className="text-xs text-zinc-500">{m.role}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
