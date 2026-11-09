import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react"

const SIMULATED_TICK_MS = 250
// the API's player URLs last 15 minutes: a loaded one is swapped for a fresh one past this
const URL_REFRESH_MS = 10 * 60 * 1000

/** When a presigned URL was signed (its X-Amz-Date, e.g. 20261109T101500Z); NaN when it doesn't say. */
const signedAt = (url: string) => {
  const stamp = /[?&]X-Amz-Date=(\d{8}T\d{6}Z)/.exec(url)?.[1]
  return stamp
    ? Date.parse(`${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13)}`)
    : Number.NaN
}

/**
 * Whether `next` should take the place of the URL the media element has. Each load of a conversation signs the
 * recording again, so the URL changes while the file doesn't: swapping it would reload the media and stop it.
 * Only another file, or (when not playing) a loaded URL about to expire, is swapped.
 */
const replaces = (current: string | undefined, next: string | undefined, playing: boolean) => {
  if (!current || !next || current.split("?")[0] !== next.split("?")[0]) {
    return true
  }
  return !playing && signedAt(next) - signedAt(current) > URL_REFRESH_MS
}

/**
 * Where a recording is and whether it plays. With a `url`, it drives the media element that gets `ref` and
 * `mediaProps`. Without one (a recording the browser doesn't have) it only keeps time, up to `knownDuration`.
 */
export const useMediaPlayback = (nextUrl: string | undefined, knownDuration: number) => {
  const media = useRef<HTMLMediaElement | null>(null)
  const ref = useCallback((element: HTMLMediaElement | null) => {
    media.current = element
  }, [])
  const [time, setTime] = useState(0)
  const [loadedDuration, setLoadedDuration] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [failed, setFailed] = useState(false)
  // the URL the media element plays: kept across re-signed URLs of the same file
  const [url, setUrl] = useState(nextUrl)
  if (nextUrl !== url && replaces(url, nextUrl, running)) {
    setUrl(nextUrl)
    setFailed(false)
  }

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
