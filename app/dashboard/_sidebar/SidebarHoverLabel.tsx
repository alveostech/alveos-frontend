"use client"

import { useRef, useState, type FocusEvent, type ReactNode } from "react"
import { SIDEBAR_BESIDE, SIDEBAR_LABEL } from "./sidebar-classes"

/**
 * An entry of the closed sidebar, with its name beside it while it's hovered or focused from the
 * keyboard. Only for sighted users: the entry already has the name as its accessible label.
 */
export const SidebarHoverLabel = ({ label, children }: { label: string, children: ReactNode }) => {
  const [position, setPosition] = useState<{ top: number, left: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const show = () => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect) {
      setPosition({ top: rect.top, left: rect.right })
    }
  }

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    // Not the focus a click leaves behind: the name would stay after the pointer has gone.
    if (event.target.matches(":focus-visible")) {
      show()
    }
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={show}
      onMouseLeave={() => setPosition(null)}
      onFocus={handleFocus}
      onBlur={() => setPosition(null)}
    >
      {children}
      {position && (
        <div aria-hidden style={position} className={`${SIDEBAR_BESIDE} pointer-events-none`}>
          <span className={SIDEBAR_LABEL}>{label}</span>
        </div>
      )}
    </div>
  )
}
