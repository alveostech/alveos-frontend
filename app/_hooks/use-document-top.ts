import { useEffect, useLayoutEffect, useState } from "react"

/**
 * Writes the element's distance from the top of the document, in px, to the
 * CSS variable `name` on the element itself, so descendants can size against
 * it. Re-measured after every render of the caller (content above may have
 * appeared or gone, e.g. a row of filters) and whenever the window resizes or
 * the body changes size. Returns a callback ref, so an element that mounts
 * later is measured too.
 */
export const useDocumentTop = <T extends HTMLElement>(name: `--${string}`) => {
  const [element, setElement] = useState<T | null>(null)

  useLayoutEffect(() => {
    if (element) {
      element.style.setProperty(name, `${element.getBoundingClientRect().top + window.scrollY}px`)
    }
  })

  useEffect(() => {
    if (!element) {
      return
    }
    const measure = () => element.style.setProperty(name, `${element.getBoundingClientRect().top + window.scrollY}px`)
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    window.addEventListener("resize", measure)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [element, name])

  return setElement
}
