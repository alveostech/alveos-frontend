"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

type FileDropOverlayProps = {
  /** What dropping does. */
  label: ReactNode
  onDrop: (files: File[]) => void
}

const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false

/** Makes the whole page a drop target: covers the screen while files are dragged over it. */
export const FileDropOverlay = ({ label, onDrop }: FileDropOverlayProps) => {
  const [dragging, setDragging] = useState(false)
  // Moving between elements fires an enter and a leave: only the last leave is out of the page.
  const depth = useRef(0)

  useEffect(() => {
    const handleEnter = (event: DragEvent) => {
      if (carriesFiles(event)) {
        depth.current++
        setDragging(true)
      }
    }
    const handleOver = (event: DragEvent) => {
      if (carriesFiles(event)) {
        event.preventDefault()
      }
    }
    const handleLeave = (event: DragEvent) => {
      if (carriesFiles(event)) {
        depth.current = Math.max(0, depth.current - 1)
        setDragging(depth.current > 0)
      }
    }
    const handleDrop = (event: DragEvent) => {
      if (carriesFiles(event)) {
        event.preventDefault()
        depth.current = 0
        setDragging(false)
        onDrop([...(event.dataTransfer?.files ?? [])])
      }
    }

    document.addEventListener("dragenter", handleEnter)
    document.addEventListener("dragover", handleOver)
    document.addEventListener("dragleave", handleLeave)
    document.addEventListener("drop", handleDrop)
    return () => {
      document.removeEventListener("dragenter", handleEnter)
      document.removeEventListener("dragover", handleOver)
      document.removeEventListener("dragleave", handleLeave)
      document.removeEventListener("drop", handleDrop)
    }
  }, [onDrop])

  if (!dragging) {
    return null
  }

  return (
    // Beside the sidebar, not over it: its left edge follows the sidebar's width (globals.css).
    <div className="file-drop-overlay pointer-events-none fixed inset-y-0 right-0 z-50 bg-black/70 py-4 pr-4 backdrop-blur-[6px]">
      <div className="flex h-full items-center justify-center rounded-2xl border-2 border-solid border-[#f5d33b] text-lg font-semibold text-[#f4f4f5]">
        {/* One flex item: otherwise each piece of rich text is its own item and the spaces between them drop. */}
        <span>{label}</span>
      </div>
    </div>
  )
}
