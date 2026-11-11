"use client"

import { useRef, type ReactNode } from "react"
import { AudioLines, Download, FileText, Image, RotateCcw, Upload, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { SOURCE_FILE_ACCEPT } from "@/app/_lib/issues/issue-sources"
import type { IssueSource, SourceKind } from "@/app/_lib/issues/types"

const KIND_ICONS: Record<SourceKind, LucideIcon> = {
  document: FileText,
  image: Image,
  recording: AudioLines,
}

// A change set waiting for review stands out in amber.
const TO_REVIEW_CLASSES = "border-orange-300 bg-orange-50/50 dark:border-orange-900/60 dark:bg-orange-950/20"

const PILL_CLASSES = "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"

type IssueSourceRowProps = {
  source: IssueSource
  /** One line with a short status (e.g. in the issue drawer); otherwise a second line says who uploaded it or what it changed. */
  compact?: boolean
  /** Opens the source: its review, or its summary and transcript once processed. */
  onOpen?: (source: IssueSource) => void
  /** Reviews a failed source again; without it, a failed one has no action. */
  onRetry?: (source: IssueSource) => void
}

/** One source of an issue: what it is, where its change set stands, and the action that fits. */
const IssueSourceRow = ({ source, compact = false, onOpen, onRetry }: IssueSourceRowProps) => {
  const t = useTranslations("issueDetail.sources")
  const Icon = KIND_ICONS[source.kind]
  const kind = t(`kinds.${source.kind}`)

  let detail: string
  let status: ReactNode
  let action: ReactNode = null
  switch (source.state) {
    case "processing":
      detail = t("uploaded", { kind, name: source.uploadedBy })
      status = <span className={`${PILL_CLASSES} bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300`}>{t("processing")}</span>
      break
    case "failed":
      detail = t(`failures.${source.reason}`)
      status = <span className={`${PILL_CLASSES} bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300`}>{t("failed")}</span>
      action = onRetry && (
        <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => onRetry(source)}>
          {t("retry")}
        </Button>
      )
      break
    case "toReview":
      detail = t("uploaded", { kind, name: source.uploadedBy })
      status = (
        <span className={`${PILL_CLASSES} bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300`}>
          {t("toReview", { count: source.proposedChanges })}
        </span>
      )
      action = (
        <Button size="sm" onClick={() => onOpen?.(source)}>
          {t("review")}
        </Button>
      )
      break
    case "processed":
      if (!source.reviewed) {
        detail = t("withIssue", { kind, name: source.uploadedBy })
        status = null
        // a recording opens with its player and transcript
        action = source.kind === "recording" ? (
          <Button variant="secondary" size="sm" onClick={() => onOpen?.(source)}>
            {t("open")}
          </Button>
        ) : (
          <Button variant="secondary" size="sm" icon={Download} onClick={() => onOpen?.(source)}>
            {t("download")}
          </Button>
        )
        break
      }
      detail = t("accepted", { kind, count: source.appliedChanges })
      status = (
        <span className={`${PILL_CLASSES} bg-green-50 text-green-800 dark:bg-green-500/15 dark:text-green-300`}>
          {t("processed")}
        </span>
      )
      action = (
        <Button variant="secondary" size="sm" onClick={() => onOpen?.(source)}>
          {t("open")}
        </Button>
      )
      break
  }

  return (
    <li
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border text-sm ${compact ? "px-3 py-2" : "px-3 py-2.5"} ${
        source.state === "toReview" ? TO_REVIEW_CLASSES : "border-black/8 dark:border-white/[.145]"
      }`}
    >
      <Icon aria-hidden className="size-4.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
      {compact ? (
        <span className="min-w-0 flex-1 truncate font-medium text-black dark:text-zinc-50" title={source.title}>
          {source.title}
        </span>
      ) : (
        <span className="flex min-w-40 flex-1 flex-col gap-0.5">
          <span className="font-medium text-black dark:text-zinc-50">{source.title}</span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{detail}</span>
        </span>
      )}
      {status}
      {action}
    </li>
  )
}

type IssueSourceListProps = {
  sources: IssueSource[]
  /** Shows only this many, newest first (e.g. in the issue drawer, with compact rows). */
  limit?: number
  /** Opens a source's review, or its summary and transcript once processed. */
  onOpenSource?: (source: IssueSource) => void
  onRetrySource?: (source: IssueSource) => void
}

/** An issue's sources, each with where its change set stands. */
export const IssueSourceList = ({ sources, limit, onOpenSource, onRetrySource }: IssueSourceListProps) => {
  const t = useTranslations("issueDetail.sources")
  const shown = limit === undefined ? sources : sources.slice(-limit).reverse()

  if (sources.length === 0) {
    return <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {shown.map((source) => (
        <IssueSourceRow key={source.id} source={source} compact={limit !== undefined} onOpen={onOpenSource} onRetry={onRetrySource} />
      ))}
    </ul>
  )
}

type IssueAttachButtonProps = {
  /** Shorter label and size, e.g. next to a section title in the drawer. */
  compact?: boolean
  onAttach: (files: File[]) => void
}

/** Picks one or more documents or images to add to an issue as sources. */
export const IssueAttachButton = ({ compact = false, onAttach }: IssueAttachButtonProps) => {
  const t = useTranslations("issueDetail.sources")
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={SOURCE_FILE_ACCEPT}
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          if (files.length > 0) {
            onAttach(files)
          }
          // Lets the same file be picked again.
          event.target.value = ""
        }}
      />
      <Button
        variant={compact ? "ghost" : "secondary"}
        size="sm"
        icon={Upload}
        onClick={() => inputRef.current?.click()}
      >
        {compact ? t("attachShort") : t("attach")}
      </Button>
    </>
  )
}
