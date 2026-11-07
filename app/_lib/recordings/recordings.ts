/** A speaker of a transcribed recording, for its uploader to name: who they seem to be, and the name they go by. */
export type RecordingSpeaker = { label: string, hint: string, suggestedName: string | null, name: string | null }

// The API's types for recordings, by extension: browsers give some of them other names (audio/x-m4a, audio/x-wav…)
const RECORDING_TYPES: Record<string, "audio/mpeg" | "audio/mp4" | "audio/wav" | "video/mp4" | "video/quicktime"> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  mp4: "video/mp4",
  mov: "video/quicktime",
}

export const RECORDING_EXTENSIONS = Object.keys(RECORDING_TYPES)

// as the API's limits (utils/transcription)
const MAX_AUDIO_BYTES = 300 * 1024 * 1024
const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024
export const MAX_RECORDING_SECONDS = 2 * 60 * 60

const extensionOf = (file: { name: string }) => file.name.split(".").pop()?.toLowerCase() ?? ""

/** The API's type for a recording, from its extension; `undefined` when it isn't one. */
export const recordingMimeType = (file: { name: string }) => RECORDING_TYPES[extensionOf(file)]

export const isRecordingFile = (file: { name: string }) => recordingMimeType(file) !== undefined

/** How long a recording is, read from its metadata in the browser; `null` when the browser can't read it. */
const measureDuration = (file: File) => new Promise<number | null>((resolve) => {
  const url = URL.createObjectURL(file)
  const media = document.createElement(recordingMimeType(file)?.startsWith("video/") ? "video" : "audio")
  const done = (duration: number | null) => {
    URL.revokeObjectURL(url)
    media.removeAttribute("src")
    resolve(duration)
  }
  media.preload = "metadata"
  media.onloadedmetadata = () => done(Number.isFinite(media.duration) && media.duration > 0 ? media.duration : null)
  media.onerror = () => done(null)
  media.src = url
})

/** Why a recording can't be added: too large for its kind, longer than two hours, or a duration the browser can't read. */
export type RecordingRefusal = "tooLarge" | "tooLong" | "unreadable"

/**
 * Checks a recording before it's uploaded, as the API will: its size, and its duration (which the API
 * needs, and only the browser can measure). The whole seconds to declare, or why it's refused.
 */
export const checkRecording = async(file: File): Promise<{ durationSeconds: number } | { refusal: RecordingRefusal }> => {
  const video = recordingMimeType(file)?.startsWith("video/") ?? false
  if (file.size > (video ? MAX_VIDEO_BYTES : MAX_AUDIO_BYTES)) {
    return { refusal: "tooLarge" }
  }
  const duration = await measureDuration(file)
  if (duration === null) {
    return { refusal: "unreadable" }
  }
  const durationSeconds = Math.ceil(duration)
  return durationSeconds > MAX_RECORDING_SECONDS ? { refusal: "tooLong" } : { durationSeconds }
}
