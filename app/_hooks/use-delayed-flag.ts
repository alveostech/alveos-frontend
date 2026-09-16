import { useEffect, useState } from "react"

export const useDelayedFlag = (active: boolean, delayMs: number): boolean => {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!active) {
      return
    }

    const timeout = setTimeout(() => setShow(true), delayMs)
    return () => {
      clearTimeout(timeout)
      setShow(false)
    }
  }, [active, delayMs])

  return show
}
