import { useEffect, useEffectEvent } from "react"
import { isTypingTarget } from "@/app/_lib/shortcuts/is-typing"

export type ShortcutBinding = {
  /** The key as `KeyboardEvent.key` gives it, lower case: "k", "?", "/". */
  key: string
  /** With ⌘ (Apple) or Ctrl held: then it also fires while typing in a field. */
  mod?: boolean
  run: () => void
}

/**
 * Binds page-wide keyboard shortcuts. A plain key does nothing while someone is typing in a field; none of
 * them fires while a dialog is open, which has the keyboard to itself, or when something else took the key.
 */
export const useShortcuts = (bindings: ShortcutBinding[]) => {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || document.querySelector("dialog[open]")) {
      return
    }
    const mod = event.metaKey || event.ctrlKey
    if (!mod && isTypingTarget(event.target)) {
      return
    }
    const key = event.key.toLowerCase()
    const binding = bindings.find((candidate) => candidate.key === key && (candidate.mod ?? false) === mod)
    if (binding) {
      event.preventDefault()
      binding.run()
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])
}
