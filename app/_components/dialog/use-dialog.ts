import {
  useEffect,
  useRef,
  type MouseEvent,
  type SyntheticEvent,
} from "react"

/**
 * Drives a native `<dialog>` from a controlled `open` prop, shared by `Modal`
 * and `Drawer`. The parent owns the state: Esc and backdrop clicks only ask it
 * to close via `onClose`, they never close the dialog on their own.
 */
export const useDialog = (open: boolean, onClose: () => void) => {
  const ref = useRef<HTMLDialogElement>(null)
  // Where the pointer went down: a drag that starts inside the panel and ends
  // on the backdrop (e.g. selecting text) must not close the dialog.
  const pressedOnBackdrop = useRef(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) {
      return
    }
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    // A `cancel` from inside (e.g. a file input whose picker was dismissed)
    // bubbles up here too: only the dialog's own, from Esc, closes it.
    if (event.target !== event.currentTarget) {
      return
    }
    event.preventDefault()
    onClose()
  }

  // The panel fills the whole <dialog> box, so an event targeting the
  // <dialog> element itself can only come from its ::backdrop.
  const onMouseDown = (event: MouseEvent<HTMLDialogElement>) => {
    pressedOnBackdrop.current = event.target === event.currentTarget
  }

  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (pressedOnBackdrop.current && event.target === event.currentTarget) {
      onClose()
    }
    pressedOnBackdrop.current = false
  }

  return { ref, onCancel, onMouseDown, onClick }
}
