import { useEffect, useRef, useState, type FocusEvent } from "react"

// How long the pointer must rest on an unpinned sidebar before it opens, so crossing it on the way elsewhere doesn't.
const OPEN_DELAY_MS = 150

/**
 * An unpinned (collapsed) sidebar opens over the page while hovered or focused, and shrinks
 * back when the pointer or focus leaves.
 */
export const useSidebarPeek = (collapsed: boolean) => {
  const [peeking, setPeeking] = useState(false)
  // Unpinning happens under the pointer: stay narrow until it leaves, instead of reopening at once.
  const [suppressed, setSuppressed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const open = () => {
    if (!collapsed || suppressed) {
      return
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setPeeking(true), OPEN_DELAY_MS)
  }

  const close = () => {
    clearTimeout(timer.current)
    setPeeking(false)
    setSuppressed(false)
  }

  const suppress = () => {
    clearTimeout(timer.current)
    setPeeking(false)
    setSuppressed(true)
  }

  return {
    peeking: collapsed && peeking,
    suppress,
    peekHandlers: {
      onMouseEnter: open,
      onMouseLeave: close,
      onFocus: () => {
        if (collapsed && !suppressed) {
          setPeeking(true)
        }
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          close()
        }
      },
    },
  }
}
