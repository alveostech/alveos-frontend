"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Check, ChevronDown, CircleDot, Copy, LoaderCircle, Maximize2, Pause, Play, UsersRound } from "lucide-react"
import { useTranslations } from "next-intl"
import { ASSISTANT_FILE_KIND_ICONS } from "@/app/_components/assistant-chat/AssistantFiles"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { SpeakerNamesModal } from "@/app/_components/speaker-names-modal/SpeakerNamesModal"
import type { AssistantFile } from "@/app/_lib/assistant/assistant-files"
import { assistantFileKind } from "@/app/_lib/assistant/file-kind"
import type { AssistantTicket, AssistantTranscript, AssistantTranscriptLine } from "@/app/_lib/assistant/assistant-exchange"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import { useMediaPlayback } from "./use-media-playback"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

const ICON_BUTTON = `shrink-0 text-fg-muted! hover:text-fg! dark:hover:text-white! ${FOCUS_RING}`

const COPIED_MS = 1500

// How many lines the card shows: the one playing and those just before it, or the first ones.
const COMPACT_LINES = 3

/** "Marco (Rossi Srl)": Marco, of Rossi Srl. Without parentheses, the name alone. */
const splitSpeaker = (speaker: string) => {
  const match = /^(.*?)\s*\((.+)\)$/.exec(speaker)
  return match ? { name: match[1], organization: match[2] } : { name: speaker, organization: null }
}

const Highlighted = ({ text, part }: { text: string, part?: string }) => {
  const start = part ? text.indexOf(part) : -1
  if (!part || start === -1) {
    return text
  }
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-accent/20 px-1 py-px text-accent-fg box-decoration-clone">{part}</mark>
      {text.slice(start + part.length)}
    </>
  )
}

type TranscriptLineProps = {
  line: AssistantTranscriptLine
  current: boolean
  /** Scrolled into view while it plays: in the full transcript, not in the card, whose list would jump. */
  follow?: boolean
  onSeek: (at: number) => void
  onShowTicket: (key: string) => void
}

const TranscriptLine = ({ line, current, follow = false, onSeek, onShowTicket }: TranscriptLineProps) => {
  const t = useTranslations("alvyActivity")
  const ref = useRef<HTMLLIElement>(null)
  const { name, organization } = splitSpeaker(line.speaker)

  useEffect(() => {
    if (follow && current) {
      ref.current?.scrollIntoView({ block: "nearest" })
    }
  }, [follow, current])

  return (
    <li
      ref={ref}
      aria-current={current || undefined}
      onClick={() => onSeek(line.at)}
      className={`relative flex cursor-pointer gap-3 rounded-md py-2 pr-2 pl-3 transition-colors duration-150 ${current ? "" : "hover:bg-fg/4 dark:hover:bg-white/4"}`}
    >
      {current && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-accent" />}
      <button
        type="button"
        aria-label={t("jumpTo", { time: formatTimestamp(line.at) })}
        onClick={() => onSeek(line.at)}
        className={`h-fit shrink-0 cursor-pointer rounded font-mono text-[12px] leading-5 ${current ? "text-accent-fg" : "text-fg-subtle hover:text-fg"} ${FOCUS_RING}`}
      >
        {formatTimestamp(line.at)}
      </button>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[12.5px] leading-5">
          <span className={`font-semibold ${organization ? "text-blue-700 dark:text-blue-300" : "text-fg"}`}>{name}</span>
          {organization && <span className="text-fg-subtle"> · {organization}</span>}
        </span>
        <p className={`text-[13.5px] leading-relaxed ${current ? "text-fg" : "text-fg-muted"}`}>
          <Highlighted text={line.text} part={line.highlight} />
          {line.ticketKey && (
            <button
              type="button"
              aria-label={t("showTicket", { key: line.ticketKey })}
              onClick={(event) => {
                event.stopPropagation()
                onShowTicket(line.ticketKey as string)
              }}
              className={`ml-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-accent-line/30 bg-accent/10 px-1.5 align-[1px] font-mono text-[11px] leading-[18px] whitespace-nowrap text-accent-fg transition-colors duration-150 hover:bg-accent/20 ${FOCUS_RING}`}
            >
              <CircleDot aria-hidden size={11} />
              {line.ticketKey}
            </button>
          )}
        </p>
      </div>
    </li>
  )
}

type Playback = ReturnType<typeof useMediaPlayback>

/** A moment a ticket comes from, on the track: where, and the ticket's key (or title, before it's created). */
type TrackMark = { at: number, ticket: string }

/** Play, and where the recording is: a track with the moments tickets come from marked on it, each a jump there. */
const Player = ({ playback, marks }: { playback: Playback, marks: TrackMark[] }) => {
  const t = useTranslations("alvyActivity")
  const { time, duration, playing, failed, toggle, seek } = playback
  const fraction = (at: number) => (duration > 0 ? Math.min(at / duration, 1) : 0)
  const percent = (at: number) => `${fraction(at) * 100}%`

  return (
    <div className="flex items-center gap-3">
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
      <div className="relative flex h-5 min-w-0 flex-1 items-center">
        <span aria-hidden className="h-1 w-full rounded-full bg-surface-3 dark:bg-[#3f3f46]" />
        <span aria-hidden style={{ width: percent(time) }} className="absolute left-0 h-1 rounded-full bg-accent" />
        <span aria-hidden style={{ left: percent(time) }} className="absolute size-3 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_3px_rgb(0_0_0/0.35)]" />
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
        {/* Above the track's input, so they take the click; taller than the track and ringed in the card's
            colour, so they still show over the part already played. Their label opens below: the card clips above. */}
        {duration > 0 && !failed && marks.map(({ at, ticket }) => {
          const where = fraction(at)
          const align = where < 0.2 ? "left-0" : where > 0.8 ? "right-0" : "left-1/2 -translate-x-1/2"
          return (
            <button
              key={`${at}-${ticket}`}
              type="button"
              aria-label={t("jumpToTicket", { time: formatTimestamp(at), ticket })}
              onClick={() => seek(at)}
              style={{ left: percent(at) }}
              className={`group/mark absolute z-10 flex h-5 w-3 -translate-x-1/2 cursor-pointer items-center justify-center rounded-sm ${FOCUS_RING}`}
            >
              <span
                aria-hidden
                className="h-4 w-1 rounded-full bg-accent ring-2 ring-surface transition-[height,box-shadow] duration-150 group-hover/mark:h-[18px] group-hover/mark:shadow-[0_0_0_4px_rgb(245_211_59/0.35)] motion-reduce:transition-none dark:ring-[#161618]"
              />
              <span
                aria-hidden
                className={`pointer-events-none absolute top-full z-30 mt-1.5 ${align} max-w-48 truncate rounded-md border border-line bg-surface px-2 py-1 font-mono text-[11px] whitespace-nowrap text-fg opacity-0 shadow-lg transition-opacity duration-100 group-hover/mark:opacity-100 group-focus-visible/mark:opacity-100 dark:border-[#2a2a30] dark:bg-[#1a1a1e]`}
              >
                <span className="text-accent-fg">{ticket}</span> · {formatTimestamp(at)}
              </span>
            </button>
          )
        })}
      </div>
      <span className="shrink-0 font-mono text-[11.5px] text-fg-subtle tabular-nums">
        <span className="text-fg-muted">{formatTimestamp(time)}</span> / {formatTimestamp(duration)}
      </span>
    </div>
  )
}

type AlvyRecordingCardProps = {
  file: AssistantFile
  transcript?: AssistantTranscript
  /** The activity's tickets: those that come from this recording are counted and marked on its track. */
  tickets: AssistantTicket[]
  defaultOpen?: boolean
  onShowTicket: (key: string) => void
  /** Names the recording's speakers, once transcribed; whether they were saved. */
  onNameSpeakers?: (names: { label: string, name: string | null }[]) => Promise<boolean>
}

/**
 * A recording among the activity's files: its name, length, transcription state and tickets; open, its player
 * and the lines around where it is, with the whole transcript a click away, in a modal sharing the same player.
 * Once transcribed, its speakers can be named. It keeps playing while closed. Dark-only.
 */
export const AlvyRecordingCard = ({ file, transcript, tickets, defaultOpen = false, onShowTicket, onNameSpeakers }: AlvyRecordingCardProps) => {
  const t = useTranslations("alvyActivity")
  const bodyId = useId()
  const playback = useMediaPlayback(file.url, transcript?.durationSeconds ?? 0)
  const { ref, mediaProps, time, duration, failed, seek } = playback
  const [open, setOpen] = useState(defaultOpen)
  const [fullOpen, setFullOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [naming, setNaming] = useState(false)
  const status = transcript?.status ?? "ready"
  const speakers = transcript?.speakers ?? []

  // Whether a video has pictures, once its metadata is in: an .mp4 can be only sound (e.g. a call saved as one).
  // Hidden until known, so that no black frame shows first; without pictures it shows as a voice recording.
  const [hasPicture, setHasPicture] = useState<boolean | null>(null)
  const kind = assistantFileKind(file.name)
  const { icon: Icon, classes } = ASSISTANT_FILE_KIND_ICONS[kind === "video" && hasPicture === false ? "audio" : kind]
  const lines = transcript?.lines ?? []
  const currentLine = time > 0 ? lines.findLast((line) => line.at <= time) : undefined
  const currentIndex = currentLine ? lines.indexOf(currentLine) : -1
  const compactStart = Math.max(0, currentIndex - COMPACT_LINES + 1)
  const compactLines = lines.slice(compactStart, Math.max(currentIndex + 1, COMPACT_LINES))
  const fromHere = tickets.filter((ticket) => ticket.evidence?.fileName === file.name)
  const marks = fromHere.flatMap(({ evidence, key, title }): TrackMark[] => (
    evidence?.at === null || evidence?.at === undefined ? [] : [{ at: evidence.at, ticket: key ?? title }]
  ))

  const toggle = () => setOpen((current) => !current)

  // From the full transcript, the ticket is in the panel behind it.
  const showTicketFromFull = (key: string) => {
    setFullOpen(false)
    onShowTicket(key)
  }

  const copy = () => {
    const text = lines.map((line) => `${formatTimestamp(line.at)} ${line.speaker}: ${line.text}`).join("\n")
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), COPIED_MS)
    })
  }

  return (
    <div className="rounded-xl border border-line bg-surface dark:bg-[#161618]">
      {file.url && kind === "audio" && <audio ref={ref} {...mediaProps} />}

      {/* The whole row opens and closes it with the mouse; the chevron is the control for everyone else. */}
      <div onClick={toggle} className="flex cursor-pointer items-center gap-2.5 py-2.5 pr-2 pl-2.5">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${classes}`}>
          <Icon aria-hidden size={15} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[13px] font-medium text-fg">{file.name}</span>
          <span className="flex items-center gap-2 text-[12px] text-fg-muted">
            <span className="font-mono tabular-nums">{formatTimestamp(duration)}</span>
            {status === "processing" && (
              <span className="inline-flex items-center gap-1 text-fg-muted">
                <LoaderCircle aria-hidden size={11} className="animate-spin motion-reduce:animate-none" />
                {t("recordingProcessing")}
              </span>
            )}
            {status === "failed" && <span className="text-red-700 dark:text-red-300">{t("recordingFailed")}</span>}
            {fromHere.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-accent-line/30 bg-accent/10 px-1.5 font-mono text-[11px] leading-[18px] text-accent-fg">
                <CircleDot aria-hidden size={11} />
                <span aria-hidden>{fromHere.length}</span>
                <span className="sr-only">{t("ticketCount", { count: fromHere.length })}</span>
              </span>
            )}
          </span>
        </span>
        {onNameSpeakers && status === "ready" && speakers.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            square
            icon={UsersRound}
            aria-label={t("nameSpeakers", { name: file.name })}
            title={t("nameSpeakers", { name: file.name })}
            onClick={(event) => {
              event.stopPropagation()
              setNaming(true)
            }}
            className={ICON_BUTTON}
          />
        )}
        {lines.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            square
            icon={Maximize2}
            aria-label={t("openTranscript")}
            onClick={(event) => {
              event.stopPropagation()
              setFullOpen(true)
            }}
            className={ICON_BUTTON}
          />
        )}
        <Button
          variant="ghost"
          size="sm"
          square
          icon={ChevronDown}
          aria-label={t(open ? "collapseRecording" : "expandRecording", { name: file.name })}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={(event) => {
            event.stopPropagation()
            toggle()
          }}
          className={`${ICON_BUTTON} [&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-out motion-reduce:[&_svg]:transition-none ${open ? "[&_svg]:rotate-180" : ""}`}
        />
      </div>

      {/* Rows from 0fr to 1fr: opens to its content's height, whatever it is. */}
      <div
        id={bodyId}
        className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div inert={!open} className="min-h-0 overflow-hidden">
          <div className="flex flex-col gap-2 border-t border-line px-2.5 pt-3 pb-2.5">
            {file.url && kind === "video" && (
              <video
                ref={ref}
                {...mediaProps}
                onLoadedMetadata={(event) => {
                  mediaProps.onLoadedMetadata(event)
                  setHasPicture(event.currentTarget.videoWidth > 0)
                }}
                playsInline
                className={hasPicture ? "max-h-48 w-full rounded-lg bg-black" : "hidden"}
              />
            )}
            {(file.url || transcript) && <div className="px-1"><Player playback={playback} marks={marks} /></div>}
            {failed && <p role="alert" className="px-1 text-[12.5px] text-red-700 dark:text-red-300">{t("playbackFailed")}</p>}
            {transcript?.placeholder && (
              <p className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1.5 text-[12.5px] text-amber-800 dark:text-amber-200">{t("placeholderTranscript")}</p>
            )}

            {lines.length > 0
              ? (
                <ol className="flex flex-col">
                  {/* keyed by position in the transcript: two lines can start in the same second */}
                  {compactLines.map((line, index) => (
                    <TranscriptLine key={compactStart + index} line={line} current={line === currentLine} onSeek={seek} onShowTicket={onShowTicket} />
                  ))}
                </ol>
              )
              : (
                <p className={`px-1 py-2 text-[13px] ${status === "failed" ? "text-red-700 dark:text-red-300" : "text-fg-muted"}`}>
                  {t(status === "processing" ? "transcriptProcessing" : status === "failed" ? "transcriptFailed" : "transcriptUnavailable")}
                </p>
              )}

            {lines.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                icon={Maximize2}
                iconPosition="right"
                onClick={() => setFullOpen(true)}
                className={`w-full justify-center rounded-lg! text-[12.5px]! ${FOCUS_RING}`}
              >
                {t("openTranscript")}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={fullOpen}
        onClose={() => setFullOpen(false)}
        size="lg"
        title={file.name}
        description={formatTimestamp(duration)}
        headerActions={(
          <Button
            variant="ghost"
            size="sm"
            square
            icon={copied ? Check : Copy}
            aria-label={copied ? t("copied") : t("copy")}
            onClick={copy}
            className={ICON_BUTTON}
          />
        )}
      >
        <div className="flex flex-col gap-3">
          <Player playback={playback} marks={marks} />
          <ol className="flex flex-col gap-0.5">
            {lines.map((line, index) => (
              <TranscriptLine key={index} line={line} current={line === currentLine} follow onSeek={seek} onShowTicket={showTicketFromFull} />
            ))}
          </ol>
        </div>
      </Modal>

      {onNameSpeakers && (
        <SpeakerNamesModal open={naming} onClose={() => setNaming(false)} fileName={file.name} speakers={speakers} onSave={onNameSpeakers} />
      )}
    </div>
  )
}
