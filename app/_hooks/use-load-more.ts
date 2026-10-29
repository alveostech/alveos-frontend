import { useCallback, useEffect, useRef } from "react"

// Starts loading a little before the end comes into view, so scrolling rarely waits.
const ROOT_MARGIN = "200px"

/**
 * Scroll-to-load: put the returned ref on an element at the end of a list, and `onLoadMore` runs
 * whenever that element comes into view (inside any scrolling ancestor) while `enabled` — i.e. not
 * loading and with more to load. Turning `enabled` back on re-checks, so a short page that leaves
 * the element visible keeps loading.
 */
export const useLoadMore = (onLoadMore: () => void, enabled: boolean) => {
  const latest = useRef(onLoadMore)
  useEffect(() => {
    latest.current = onLoadMore
  })

  return useCallback((element: HTMLElement | null) => {
    if (!element || !enabled) {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          latest.current()
        }
      },
      { rootMargin: ROOT_MARGIN },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [enabled])
}
