"use client"

import { useState } from "react"
import { Paperclip, X } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { downloadIssueAttachment } from "@/app/_lib/issues/issue-attachments"
import type { MessageAttachment } from "@/app/_lib/issues/types"

type MessageAttachmentsProps = {
  attachments: MessageAttachment[]
  /** Set while composing: each file gets a remove button instead of downloading. */
  onRemove?: (attachment: MessageAttachment) => void
}

const KB = 1024
const MB = 1024 * KB

const CHIP_CLASSES =
  "flex max-w-full items-center gap-1.5 rounded-md border border-black/10 bg-white px-2 py-1 text-xs text-zinc-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300"

/** The files of a message, as chips: sent ones download on click, ones being composed can be removed. */
export const MessageAttachments = ({ attachments, onRemove }: MessageAttachmentsProps) => {
  const t = useTranslations("messageAttachments")
  const format = useFormatter()
  const [failed, setFailed] = useState(false)

  if (attachments.length === 0) {
    return null
  }

  const download = async(attachment: MessageAttachment) => {
    setFailed(!(await downloadIssueAttachment(attachment)))
  }

  return (
    <div className="flex flex-col gap-1">
      <ul aria-label={t("label")} className="flex flex-wrap gap-1.5">
        {attachments.map((attachment) => {
          const content = (
            <>
              <Paperclip aria-hidden className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
              <span className="truncate">{attachment.fileName}</span>
              <span className="shrink-0 text-zinc-500 dark:text-zinc-400">
                {attachment.size < MB
                  ? format.number(Math.max(1, attachment.size / KB), { style: "unit", unit: "kilobyte", maximumFractionDigits: 0 })
                  : format.number(attachment.size / MB, { style: "unit", unit: "megabyte", maximumFractionDigits: 1 })}
              </span>
            </>
          )
          return (
            <li key={attachment.id} className="min-w-0">
              {onRemove ? (
                <span className={CHIP_CLASSES}>
                  {content}
                  <button
                    type="button"
                    onClick={() => onRemove(attachment)}
                    aria-label={t("remove", { name: attachment.fileName })}
                    className="shrink-0 cursor-pointer rounded text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void download(attachment)}
                  title={t("download", { name: attachment.fileName })}
                  className={`${CHIP_CLASSES} cursor-pointer hover:bg-zinc-50 dark:hover:bg-white/10`}
                >
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {failed && <p className="text-xs text-red-600 dark:text-red-400">{t("downloadError")}</p>}
    </div>
  )
}
