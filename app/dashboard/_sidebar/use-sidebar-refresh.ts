import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useIssuesVersion } from "@/app/_lib/issues/issue-events"

// A colleague's change reaches no event here: the sidebar looks again now and then.
const REFRESH_MS = 60_000

/**
 * Changes whenever what the sidebar shows about issues may be stale: they changed in this
 * app, the user moved to another page or came back to the tab, or a minute went by.
 */
export const useSidebarRefresh = (): string => {
  const issuesVersion = useIssuesVersion()
  const pathname = usePathname()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const bump = () => {
      if (document.visibilityState === "visible") {
        setTick((current) => current + 1)
      }
    }
    const timer = setInterval(bump, REFRESH_MS)
    window.addEventListener("focus", bump)
    return () => {
      clearInterval(timer)
      window.removeEventListener("focus", bump)
    }
  }, [])

  return `${issuesVersion}:${pathname}:${tick}`
}
