"use client"

import { AudioLines, X } from "lucide-react"
import { useTranslations } from "next-intl"
import type { TranscribedRecording } from "@/app/_lib/assistant/use-assistant"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

type AlvyTranscribedNoticeProps = {
  /** Recordings whose transcript came in after Alvy answered without it. */
  recordings: TranscribedRecording[]
  /** Asks Alvy about the recording, now that it can read it. */
  onAnalyze: (recording: TranscribedRecording) => void
  onDismiss: (fileId: number) => void
}

/** Tells that a recording's transcript is ready, with a button to have Alvy go through it. Dark-only. */
export const AlvyTranscribedNotice = ({ recordings, onAnalyze, onDismiss }: AlvyTranscribedNoticeProps) => {
  const t = useTranslations("alvyTranscribedNotice")

  if (recordings.length === 0) {
    return null
  }

  return (
    <ul className="mb-2 flex flex-col gap-2">
      {recordings.map((recording) => (
        <li
          key={recording.fileId}
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-accent-line/30 bg-accent/8 py-2 pr-2 pl-3 text-[13px] text-fg"
        >
          <AudioLines aria-hidden size={15} className="shrink-0 text-accent-fg" />
          <span className="min-w-0 flex-1">{t.rich("ready", { name: recording.fileName, strong: (chunks) => <strong className="font-semibold">{chunks}</strong> })}</span>
          <button
            type="button"
            onClick={() => onAnalyze(recording)}
            className={`h-7 shrink-0 cursor-pointer rounded-full bg-accent px-3 text-[12.5px] font-semibold text-black transition-opacity duration-150 hover:opacity-90 ${FOCUS_RING}`}
          >
            {t("analyze")}
          </button>
          <button
            type="button"
            aria-label={t("dismiss")}
            onClick={() => onDismiss(recording.fileId)}
            className={`flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-fg/10 dark:hover:bg-white/10 ${FOCUS_RING}`}
          >
            <X aria-hidden size={14} />
          </button>
        </li>
      ))}
    </ul>
  )
}
