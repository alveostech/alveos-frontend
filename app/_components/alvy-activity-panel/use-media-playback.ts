import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react"

const SIMULATED_TICK_MS = 250

/**
 * Where a recording is and whether it plays. With a `url`, it drives the media element that gets `ref` and
 * `mediaProps`. Without one (a recording the browser doesn't have) it only keeps time, up to `knownDuration`.
 */
export const useMediaPlayback = (url: string | undefined, knownDuration: number) => {
  const media = useRef<HTMLMediaElement | null>(null)
  const ref = useCallback((element: HTMLMediaElement | null) => {
    media.current = element
  }, [])
  const [time, setTime] = useState(0)
  const [loadedDuration, setLoadedDuration] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [failed, setFailed] = useState(false)

  const duration = loadedDuration ?? knownDuration
  const playing = url ? running : running && time < duration

  useEffect(() => {
    if (url || !playing) {
      return
    }
    const timer = setInterval(() => setTime((current) => Math.min(current + SIMULATED_TICK_MS / 1000, duration)), SIMULATED_TICK_MS)
    return () => clearInterval(timer)
  }, [url, playing, duration])

  const toggle = () => {
    if (!url) {
      if (time >= duration) {
        setTime(0)
      }
      setRunning(!playing)
      return
    }
    if (media.current?.paused) {
      media.current.play().catch(() => setFailed(true))
    } else {
      media.current?.pause()
    }
  }

  const seek = (at: number) => {
    setTime(at)
    if (media.current) {
      media.current.currentTime = at
    }
  }

  const mediaProps = {
    src: url,
    preload: "metadata",
    onPlay: () => setRunning(true),
    onPause: () => setRunning(false),
    onTimeUpdate: (event: SyntheticEvent<HTMLMediaElement>) => setTime(event.currentTarget.currentTime),
    onLoadedMetadata: (event: SyntheticEvent<HTMLMediaElement>) => {
      const loaded = event.currentTarget.duration
      if (Number.isFinite(loaded)) {
        setLoadedDuration(loaded)
      }
    },
    onError: () => setFailed(true),
  }

  return { ref, mediaProps, time, duration, playing, failed, toggle, seek }
}
