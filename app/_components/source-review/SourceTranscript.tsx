import { useState } from "react"
import { Pause, Play, UsersRound } from "lucide-react"
import { useTranslations } from "next-intl"
import { useMediaPlayback } from "@/app/_components/alvy-activity-panel/use-media-playback"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { SpeakerNamesModal } from "@/app/_components/speaker-names-modal/SpeakerNamesModal"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import type { SourceReview } from "@/app/_lib/issues/types"

const SECTION_TITLE_CLASSES = "text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400"

/** A timestamp that jumps the player to its moment, e.g. "04:12". */
export const TimestampButton = ({ at, label, onSeek }: { at: number, label?: string, onSeek: (at: number) => void }) => {
  const t = useTranslations("sourceReview")
  return (
    <button
      type="button"
      onClick={() => onSeek(at)}
      aria-label={t("jumpTo", { time: formatTimestamp(at) })}
      className="cursor-pointer rounded bg-blue-50 px-1.5 py-px text-xs font-medium whitespace-nowrap text-blue-800 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
    >
      {label ?? formatTimestamp(at)}
    </button>
  )
}

type SourceTranscriptProps = {
  review: SourceReview
  /** The source's, named in the speakers' modal. */
  fileName: string
  /** Plays the recording, while given (the drawer is open); without it, the player only keeps time. */
  url?: string
  /** Names the recording's speakers; without it, they can't be named here. */
  onNameSpeakers?: (names: { label: string, name: string | null }[]) => Promise<boolean>
}

/**
 * What processing a source produced, to check the change set against: a player
 * (for recordings), the summary and the transcript, whose line at the player's
 * moment is highlighted, each with who says it.
 */
export const SourceTranscript = ({ review, fileName, url, onNameSpeakers }: SourceTranscriptProps) => {
  const t = useTranslations("sourceReview")
  const [naming, setNaming] = useState(false)
  const duration = review.durationSeconds
  const { ref, mediaProps, time, playing, failed, toggle, seek } = useMediaPlayback(url, duration ?? 0)
  const currentLine = review.transcript.findLast((line) => line.at <= time)
  const speakers = review.recording?.speakers ?? []

  return (
    <div className="flex flex-col gap-4">
      {url && <audio ref={ref} {...mediaProps} />}
      {duration !== null && (
        <div className="flex items-center gap-2.5 rounded-lg border border-black/8 bg-white px-2.5 py-2 dark:border-white/[.145] dark:bg-black">
          <Button size="sm" square icon={playing ? Pause : Play} aria-label={playing ? t("pause") : t("play")} onClick={toggle} disabled={failed} />
          <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/15" aria-hidden>
            <span className="absolute inset-y-0 left-0 rounded-full bg-black dark:bg-zinc-50" style={{ width: `${duration > 0 ? Math.min(time / duration, 1) * 100 : 0}%` }} />
          </span>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {formatTimestamp(time)} / {formatTimestamp(duration)}
          </span>
        </div>
      )}
      {failed && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{t("playbackFailed")}</p>}
      {review.recording?.placeholder && <Callout tone="warning">{t("placeholderTranscript")}</Callout>}

      {/* none for a source processed without a review */}
      {review.summary && (
        <section className="flex flex-col gap-1.5">
          <h3 className={SECTION_TITLE_CLASSES}>{t("summary")}</h3>
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{review.summary}</p>
        </section>
      )}

      {review.highlights.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <h3 className={SECTION_TITLE_CLASSES}>{t("highlights")}</h3>
          <ul className="flex flex-col gap-1.5">
            {review.highlights.map((quote, index) => (
              <li key={index} className="border-l-2 border-zinc-300 pl-2.5 text-sm text-zinc-700 italic dark:border-white/20 dark:text-zinc-300">
                {quote}
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.transcript.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <h3 className={`flex-1 ${SECTION_TITLE_CLASSES}`}>{t("transcript")}</h3>
            {onNameSpeakers && speakers.length > 0 && (
              <Button variant="secondary" size="sm" icon={UsersRound} onClick={() => setNaming(true)}>
                {t("nameSpeakers")}
              </Button>
            )}
          </div>
          <ol className="flex flex-col gap-1">
            {review.transcript.map((line) => (
              <li
                key={line.at}
                aria-current={line === currentLine || undefined}
                className="-mx-1.5 flex items-start gap-2.5 rounded-md px-1.5 py-1 text-sm leading-relaxed text-zinc-700 aria-current:bg-yellow-50 dark:text-zinc-300 dark:aria-current:bg-yellow-500/10"
              >
                <TimestampButton at={line.at} onSeek={seek} />
                <span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{line.speaker}</span>
                  {" "}
                  {line.text}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {onNameSpeakers && (
        <SpeakerNamesModal open={naming} onClose={() => setNaming(false)} fileName={fileName} speakers={speakers} onSave={onNameSpeakers} />
      )}
    </div>
  )
}
