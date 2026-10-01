"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/app/_components/button/Button"

export type ToastAction = { label: string, onAction: () => void }

export type ToastMessage = {
  /** Changes on every `show`, so the same text shown twice restarts the timer. */
  id: number
  text: string
  action?: ToastAction
}

let nextToastId = 0

/** Holds the one toast a page shows at a time. */
export const useToast = () => {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const show = useCallback((text: string, action?: ToastAction) => {
    setToast({ id: nextToastId++, text, action })
  }, [])
  const dismiss = useCallback(() => setToast(null), [])
  return { toast, show, dismiss }
}

// Long enough to read and, when there's one, to reach the action (e.g. Undo).
const DURATION_MS = 2500
const DURATION_WITH_ACTION_MS = 8000

/** A short confirmation at the bottom of the screen, with an optional action. */
export const Toast = ({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null
  onDismiss: () => void
}) => {
  useEffect(() => {
    if (!toast) {
      return
    }
    const timer = window.setTimeout(onDismiss, toast.action ? DURATION_WITH_ACTION_MS : DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [toast, onDismiss])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 flex justify-center"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 rounded-lg bg-zinc-900 py-2 pr-2 pl-4 text-sm text-white shadow-lg transition-[opacity,translate] duration-200 ease-out starting:translate-y-2 starting:opacity-0 dark:bg-zinc-100 dark:text-black"
        >
          <span className={toast.action ? "" : "py-1.5 pr-2"}>{toast.text}</span>
          {toast.action && (
            <Button
              size="sm"
              variant="ghost"
              className="text-blue-300! hover:bg-white/10! dark:text-blue-700! dark:hover:bg-black/10!"
              onClick={() => {
                toast.action?.onAction()
                onDismiss()
              }}
            >
              {toast.action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
