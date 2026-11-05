"use client"

import { useCallback, useEffect, useRef, useState, type PointerEvent, type SyntheticEvent } from "react"
import { createPortal } from "react-dom"

// How long the line stays once the scrolling stops.
const HIDE_DELAY_MS = 800
// How close to a scrolling area's edge the pointer has to be to show its line. Also the width of what grabs the line.
const EDGE = 12
const MIN_LENGTH = 24

type Axis = "y" | "x"
type Track = { id: number, element: HTMLElement, axis: Axis }
type Thumb = { left: number, top: number, width: number, height: number }

const isRoot = (element: HTMLElement) => element === document.documentElement

const scrollsOn = (element: HTMLElement, axis: Axis) => {
  const overflows = axis === "y" ? element.scrollHeight > element.clientHeight + 1 : element.scrollWidth > element.clientWidth + 1
  if (!overflows) {
    return false
  }
  const style = getComputedStyle(element)
  const overflow = axis === "y" ? style.overflowY : style.overflowX
  // The page scrolls unless told not to, as it is behind a modal.
  return overflow === "auto" || overflow === "scroll" || (isRoot(element) && overflow !== "hidden")
}

/** Where the area's scrolling content starts, on the screen. */
const contentOrigin = (element: HTMLElement) => {
  if (isRoot(element)) {
    return { left: 0, top: 0 }
  }
  const rect = element.getBoundingClientRect()
  return { left: rect.left + element.clientLeft, top: rect.top + element.clientTop }
}

const lineLength = (visible: number, total: number) => Math.max(MIN_LENGTH, (visible * visible) / total)

const measure = ({ element, axis }: Pick<Track, "element" | "axis">): Thumb => {
  const { left, top } = contentOrigin(element)
  if (axis === "y") {
    const length = lineLength(element.clientHeight, element.scrollHeight)
    const progress = element.scrollTop / (element.scrollHeight - element.clientHeight)
    return { left: left + element.clientWidth - EDGE, top: top + progress * (element.clientHeight - length), width: EDGE, height: length }
  }
  const length = lineLength(element.clientWidth, element.scrollWidth)
  const progress = element.scrollLeft / (element.scrollWidth - element.clientWidth)
  return { left: left + progress * (element.clientWidth - length), top: top + element.clientHeight - EDGE, width: length, height: EDGE }
}

/** The nearest scrolling area with the pointer on its right or bottom edge. */
const areaAtEdge = (from: Element | null, x: number, y: number): Pick<Track, "element" | "axis"> | null => {
  for (let element = from; element; element = element.parentElement) {
    if (!(element instanceof HTMLElement)) {
      continue
    }
    const { left, top } = contentOrigin(element)
    const right = left + element.clientWidth
    const bottom = top + element.clientHeight
    if (x < left || x > right || y < top || y > bottom) {
      continue
    }
    if (x >= right - EDGE && scrollsOn(element, "y")) {
      return { element, axis: "y" }
    }
    if (y >= bottom - EDGE && scrollsOn(element, "x")) {
      return { element, axis: "x" }
    }
  }
  return null
}

const keepToItself = (event: SyntheticEvent) => event.stopPropagation()

/**
 * The platform's scrollbar, mounted once, for whatever scrolls: native scrollbars are hidden (see
 * globals.css). While an area scrolls, or with the pointer on its edge, a yellow line on that edge shows
 * where you are, then fades out; grabbing it drags like a scrollbar. Wheel, touch and keyboard are untouched.
 *
 * The line is a popover so that it's in the top layer, above dialogs and other popovers, and inside the
 * open modal if there's one, whose outside can't be used. It keeps its events to itself, or a press on it
 * would count as a click outside whatever menu is scrolling.
 */
export const ScrollLine = () => {
  const [track, setTrack] = useState<Track | null>(null)
  const [thumb, setThumb] = useState<Thumb | null>(null)
  const [scrolling, setScrolling] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [dragging, setDragging] = useState(false)
  const trackRef = useRef<Track | null>(null)
  const draggingRef = useRef(false)
  const lineRef = useRef<HTMLDivElement | null>(null)
  const grabOffset = useRef(0)
  const nextId = useRef(0)
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const follow = useCallback((area: Pick<Track, "element" | "axis">) => {
    const current = trackRef.current
    if (current?.element !== area.element || current.axis !== area.axis) {
      nextId.current += 1
      const next = { ...area, id: nextId.current }
      trackRef.current = next
      setTrack(next)
    }
    setThumb(measure(area))
  }, [])

  useEffect(() => {
    const positions = new WeakMap<HTMLElement, { top: number, left: number }>()

    const handleScroll = (event: Event) => {
      const element = event.target === document ? document.documentElement : event.target
      if (!(element instanceof HTMLElement) || element instanceof HTMLInputElement) {
        return
      }
      const before = positions.get(element)
      positions.set(element, { top: element.scrollTop, left: element.scrollLeft })
      const movedSideways = before ? before.left !== element.scrollLeft && before.top === element.scrollTop : !scrollsOn(element, "y")
      const axis: Axis = movedSideways ? "x" : "y"
      if (!scrollsOn(element, axis)) {
        return
      }
      if (draggingRef.current) {
        setThumb(trackRef.current && measure(trackRef.current))
        return
      }
      follow({ element, axis })
      setScrolling(true)
      clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setScrolling(false), HIDE_DELAY_MS)
    }

    let frame = 0
    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "touch" || draggingRef.current || frame) {
        return
      }
      const { target, clientX, clientY } = event
      frame = requestAnimationFrame(() => {
        frame = 0
        if (target instanceof Node && lineRef.current?.contains(target)) {
          setHovered(true)
          return
        }
        const area = areaAtEdge(target instanceof Element ? target : null, clientX, clientY)
        if (area) {
          follow(area)
        }
        setHovered(Boolean(area))
      })
    }

    const handleResize = () => {
      if (trackRef.current) {
        setThumb(measure(trackRef.current))
      }
    }

    document.addEventListener("scroll", handleScroll, { capture: true, passive: true })
    document.addEventListener("pointermove", handlePointerMove, { passive: true })
    window.addEventListener("resize", handleResize)
    return () => {
      document.removeEventListener("scroll", handleScroll, { capture: true })
      document.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(frame)
      clearTimeout(hideTimer.current)
    }
  }, [follow])

  const attachLine = useCallback((node: HTMLDivElement | null) => {
    lineRef.current = node
    if (node && !node.matches(":popover-open")) {
      node.showPopover()
    }
  }, [])

  const dragTo = (event: PointerEvent<HTMLDivElement>) => {
    const current = trackRef.current
    if (!current) {
      return
    }
    const { element, axis } = current
    const origin = contentOrigin(element)
    const offset = (axis === "y" ? event.clientY - origin.top : event.clientX - origin.left) - grabOffset.current
    if (axis === "y") {
      const length = lineLength(element.clientHeight, element.scrollHeight)
      element.scrollTop = (offset / (element.clientHeight - length)) * (element.scrollHeight - element.clientHeight)
    } else {
      const length = lineLength(element.clientWidth, element.scrollWidth)
      element.scrollLeft = (offset / (element.clientWidth - length)) * (element.scrollWidth - element.clientWidth)
    }
  }

  const stopDragging = () => {
    draggingRef.current = false
    setDragging(false)
  }

  // Gone with what it was following, e.g. a closed menu.
  if (!track || !thumb || !track.element.isConnected) {
    return null
  }

  const shown = scrolling || hovered || dragging
  const active = hovered || dragging

  return createPortal(
    <div
      key={track.id}
      ref={attachLine}
      popover="manual"
      aria-hidden
      style={thumb}
      onPointerDown={(event) => {
        event.stopPropagation()
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        grabOffset.current = track.axis === "y" ? event.clientY - thumb.top : event.clientX - thumb.left
        draggingRef.current = true
        setDragging(true)
      }}
      onPointerMove={(event) => {
        if (draggingRef.current) {
          dragTo(event)
        }
      }}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onMouseDown={keepToItself}
      onClick={keepToItself}
      className={`right-auto bottom-auto m-0 cursor-pointer touch-none overflow-visible border-0 bg-transparent p-0 ${shown ? "" : "pointer-events-none"}`}
    >
      <span
        className={`pointer-events-none absolute rounded-full bg-sidebar-accent ${
          track.axis === "y" ? `inset-y-0 right-1 ${active ? "w-1" : "w-0.5"}` : `inset-x-0 bottom-1 ${active ? "h-1" : "h-0.5"}`
        } ${shown ? "opacity-100" : "opacity-0 transition-opacity duration-300 motion-reduce:transition-none"}`}
      />
    </div>,
    track.element.closest("dialog:modal") ?? document.body,
  )
}
