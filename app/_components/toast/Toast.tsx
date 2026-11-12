"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Button } from "@/app/_components/button/Button"

export type ToastAction = { label: string, onAction: () => void }

export type ToastMessage = {
  /** Unique, so the same text shown twice is two toasts. */
  id: number
  text: string
  action?: ToastAction
}

type ToastContextValue = {
  show: (text: string, action?: ToastAction) => void
  /** Takes every toast off the screen. */
  dismiss: () => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

let nextToastId = 0

// More than this at once is noise: the oldest goes.
const MAX_TOASTS = 3

// Long enough to read and, when there's one, to reach the action (e.g. Undo).
const DURATION_MS = 2500
const DURATION_WITH_ACTION_MS = 8000
// After the pointer leaves, a toast stays at least this long: it doesn't vanish under the cursor.
const MIN_REMAINING_MS = 1000

const ToastItem = ({ toast, paused, onDismiss }: { toast: ToastMessage, paused: boolean, onDismiss: (id: number) => void }) => {
  const remaining = useRef(toast.action ? DURATION_WITH_ACTION_MS : DURATION_MS)

  useEffect(() => {
    if (paused) {
      return
    }
    const startedAt = Date.now()
    const timer = window.setTimeout(() => onDismiss(toast.id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(remaining.current - (Date.now() - startedAt), MIN_REMAINING_MS)
    }
  }, [paused, toast.id, onDismiss])

  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-zinc-900 py-2 pr-2 pl-4 text-sm text-white shadow-lg transition-[opacity,translate] duration-200 ease-out starting:translate-y-2 starting:opacity-0 dark:bg-zinc-100 dark:text-black">
      <span className={toast.action ? "" : "py-1.5 pr-2"}>{toast.text}</span>
      {toast.action && (
        <Button
          size="sm"
          variant="ghost"
          className="text-blue-300! hover:bg-white/10! dark:text-blue-700! dark:hover:bg-black/10!"
          onClick={() => {
            toast.action?.onAction()
            onDismiss(toast.id)
          }}
        >
          {toast.action.label}
        </Button>
      )}
    </div>
  )
}

/**
 * Holds the toasts of everything inside it and shows them at the bottom of the screen, newest last. Above the
 * pages, so a toast outlives the page that showed it (e.g. "Created", then the app moves on). While the pointer
 * or the keyboard focus is on them, none of them times out.
 */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [paused, setPaused] = useState(false)

  const show = useCallback((text: string, action?: ToastAction) => {
    setToasts((current) => [...current, { id: nextToastId++, text, action }].slice(-MAX_TOASTS))
  }, [])
  const dismiss = useCallback(() => setToasts([]), [])
  const dismissOne = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss])

  // With none left there's nothing to leave: the next toast must not start paused.
  const isPaused = paused && toasts.length > 0

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex flex-col items-center gap-2"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} paused={isPaused} onDismiss={dismissOne} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/** Shows a short confirmation, with an optional action. Needs a `ToastProvider` above: the dashboard has one. */
export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used inside a ToastProvider")
  }
  return context
}
