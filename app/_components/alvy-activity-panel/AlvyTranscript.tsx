"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Check, Copy, Pause, Play } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Select } from "@/app/_components/input/Select"
import type { AssistantFile } from "@/app/_lib/assistant/assistant-files"
import { assistantFileKind } from "@/app/_lib/assistant/file-kind"
import type { AssistantTranscript, AssistantTranscriptLine } from "@/app/_lib/assistant/assistant-exchange"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import { useMediaPlayback } from "./use-media-playback"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60"

const WAVEFORM_BARS = 56
const COPIED_MS = 1500

/** The heights of the waveform's bars, in %. Decorative: always the same for a name, not the recording's real sound. */
const waveformOf = (name: string) => {
  const seed = [...name].reduce((total, character) => total + character.charCodeAt(0), 0)
  return Array.from({ length: WAVEFORM_BARS }, (_, index) =>
    20 + Math.abs(Math.sin(seed + index * 0.7) * Math.cos(index * 0.23)) * 80)
}

const Highlighted = ({ text, part }: { text: string, part?: string }) => {
  const start = part ? text.indexOf(part) : -1
  if (!part || start === -1) {
    return text
  }
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-[#f5d33b]/20 px-1 py-px text-[#f9e27a]">{part}</mark>
      {text.slice(start + part.length)}
    </>
  )
}

type TranscriptLineProps = {
  line: AssistantTranscriptLine
  current: boolean
  onSeek: (at: number) => void
  onShowTicket: (key: string) => void
}

const TranscriptLine = ({ line, current, onSeek, onShowTicket }: TranscriptLineProps) => {
  const t = useTranslations("alvyActivity")
  const ref = useRef<HTMLLIElement>(null)

  // Follows the recording as it plays.
  useEffect(() => {
    if (current) {
      ref.current?.scrollIntoView({ block: "nearest" })
    }
  }, [current])

  return (
    <li
      ref={ref}
      aria-current={current || undefined}
      onClick={() => onSeek(line.at)}
      className={`relative flex cursor-pointer gap-3 rounded-md py-2 pr-2 pl-3 transition-colors duration-150 ${current ? "bg-[#f5d33b]/8" : "hover:bg-white/4"}`}
    >
      {current && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-[#f5d33b]" />}
      <button
        type="button"
        aria-label={t("jumpTo", { time: formatTimestamp(line.at) })}
        onClick={() => onSeek(line.at)}
        className={`h-fit shrink-0 cursor-pointer rounded font-mono text-[12px] leading-5 text-[#71717a] hover:text-[#f4f4f5] ${FOCUS_RING}`}
      >
        {formatTimestamp(line.at)}
      </button>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[12.5px] font-medium text-blue-300">{line.speaker}</span>
        <p className="text-[13.5px] leading-relaxed text-[#e4e4e7]">
          <Highlighted text={line.text} part={line.highlight} />
          {line.ticketKey && (
            <button
              type="button"
              aria-label={t("showTicket", { key: line.ticketKey })}
              onClick={(event) => {
                event.stopPropagation()
                onShowTicket(line.ticketKey as string)
              }}
              className={`ml-1.5 cursor-pointer rounded bg-[#f5d33b]/15 px-1.5 py-px font-mono text-[11px] whitespace-nowrap text-[#f5d33b] hover:bg-[#f5d33b]/25 ${FOCUS_RING}`}
            >
              {line.ticketKey}
            </button>
          )}
        </p>
      </div>
    </li>
  )
}

type RecordingProps = {
  file: AssistantFile
  transcript?: AssistantTranscript
  /** Between the player and the transcript. */
  chooser: ReactNode
  onShowTicket: (key: string) => void
}

/** One recording: its player, and what was said in it, if known. */
const Recording = ({ file, transcript, chooser, onShowTicket }: RecordingProps) => {
  const t = useTranslations("alvyActivity")
  const { ref, mediaProps, time, duration, playing, failed, toggle, seek } = useMediaPlayback(file.url, transcript?.durationSeconds ?? 0)
  const [copied, setCopied] = useState(false)
  const lines = transcript?.lines ?? []
  const currentLine = time > 0 ? lines.findLast((line) => line.at <= time) : undefined
  const bars = waveformOf(file.name)
  const progress = duration > 0 ? time / duration : 0

  const copy = () => {
    const text = lines.map((line) => `${formatTimestamp(line.at)} ${line.speaker}: ${line.text}`).join("\n")
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), COPIED_MS)
    })
  }

  return (
    <>
      <div className="flex shrink-0 flex-col gap-3 px-4 pt-4">
        {file.url && assistantFileKind(file.name) === "video" && (
          <video ref={ref} {...mediaProps} playsInline className="max-h-48 w-full rounded-lg bg-black" />
        )}
        {file.url && assistantFileKind(file.name) === "audio" && <audio ref={ref} {...mediaProps} />}

        {(file.url || transcript) && (
          <div className="flex items-center gap-3 rounded-xl border border-[#26262a] bg-[#161618] p-2.5">
            <Button
              variant="accent"
              size="sm"
              square
              pill
              icon={playing ? Pause : Play}
              aria-label={playing ? t("pause") : t("play")}
              onClick={toggle}
              disabled={failed}
              className={`shrink-0 ${FOCUS_RING}`}
            />
            <div className="relative flex h-8 min-w-0 flex-1 items-center gap-px">
              {bars.map((height, index) => (
                <span
                  key={index}
                  aria-hidden
                  style={{ height: `${height}%` }}
                  className={`min-w-0 flex-1 rounded-full ${index / bars.length < progress ? "bg-[#f5d33b]" : "bg-[#3f3f46]"}`}
                />
              ))}
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={Math.min(time, duration)}
                aria-label={t("seek")}
                aria-valuetext={formatTimestamp(time)}
                disabled={failed || duration === 0}
                onChange={(event) => seek(Number(event.target.value))}
                className="absolute inset-0 w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
            </div>
            <span className="shrink-0 font-mono text-[11.5px] text-[#a1a1aa]">{formatTimestamp(time)} / {formatTimestamp(duration)}</span>
          </div>
        )}
        {failed && <p role="alert" className="text-[12.5px] text-red-300">{t("playbackFailed")}</p>}

        <div className="flex min-h-8 items-end justify-between gap-2">
          <div className="min-w-0 flex-1">{chooser}</div>
          {lines.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              square
              icon={copied ? Check : Copy}
              aria-label={copied ? t("copied") : t("copy")}
              onClick={copy}
              className={`shrink-0 text-[#a1a1aa]! ${FOCUS_RING}`}
            />
          )}
        </div>
      </div>

      {lines.length > 0 ? (
        <ol className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pt-2 pb-4">
          {lines.map((line) => (
            <TranscriptLine key={line.at} line={line} current={line === currentLine} onSeek={seek} onShowTicket={onShowTicket} />
          ))}
        </ol>
      ) : (
        <p className="px-4 py-3 text-[13px] text-[#a1a1aa]">{t("transcriptUnavailable")}</p>
      )}
    </>
  )
}

type AlvyTranscriptProps = {
  /** At least one. */
  recordings: AssistantFile[]
  transcripts: AssistantTranscript[]
  onShowTicket: (key: string) => void
}

/** The activity's recordings: choose one, listen to it and read what was said. Dark-only. */
export const AlvyTranscript = ({ recordings, transcripts, onShowTicket }: AlvyTranscriptProps) => {
  const t = useTranslations("alvyActivity")
  const chooserId = useId()
  const [fileName, setFileName] = useState(recordings[0].name)
  const file = recordings.find((recording) => recording.name === fileName) ?? recordings[0]

  const chooser = recordings.length > 1
    ? (
      <Select
        id={chooserId}
        size="sm"
        label={t("chooseRecording")}
        value={file.name}
        onChange={setFileName}
        options={recordings.map(({ name }) => ({ value: name, label: name }))}
      />
    )
    : <p className="truncate text-[13px] text-[#a1a1aa]">{file.name}</p>

  return (
    // Remounted per recording, so that each starts from the beginning.
    <Recording
      key={file.name}
      file={file}
      transcript={transcripts.find((transcript) => transcript.fileName === file.name)}
      chooser={chooser}
      onShowTicket={onShowTicket}
    />
  )
}
