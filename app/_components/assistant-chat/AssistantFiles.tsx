"use client"

import { FileText, Image as ImageIcon, Mail, Mic, Video, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type { AssistantFile } from "@/app/_lib/assistant/assistant-files"
import { assistantFileKind, type AssistantFileKind } from "@/app/_lib/assistant/file-kind"

/** Each kind of file's icon and colours, on its tile. */
export const ASSISTANT_FILE_KIND_ICONS: Record<AssistantFileKind, { icon: LucideIcon, classes: string }> = {
  audio: { icon: Mic, classes: "bg-blue-500/15 text-blue-700 dark:text-blue-300" },
  video: { icon: Video, classes: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
  email: { icon: Mail, classes: "bg-orange-500/15 text-orange-700 dark:text-orange-300" },
  image: { icon: ImageIcon, classes: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  document: { icon: FileText, classes: "bg-accent/15 text-accent-fg" },
}

const KILOBYTE = 1024
const MEGABYTE = 1024 * KILOBYTE

/** A file that went with a question: name, kind and size. */
export const AssistantFileCard = ({ file, className }: { file: AssistantFile, className?: string }) => {
  const t = useTranslations("assistantChat.files")
  const format = useFormatter()
  const kind = assistantFileKind(file.name)
  const { icon: Icon, classes } = ASSISTANT_FILE_KIND_ICONS[kind]
  const size = file.size < MEGABYTE
    ? format.number(Math.max(file.size / KILOBYTE, 1), { style: "unit", unit: "kilobyte", maximumFractionDigits: 0 })
    : format.number(file.size / MEGABYTE, { style: "unit", unit: "megabyte", maximumFractionDigits: 1 })

  return (
    <div className={`flex items-center gap-2.5 rounded-xl border border-line bg-surface dark:bg-[#161618] py-2 pr-3 pl-2 ${className ?? ""}`}>
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${classes}`}>
        <Icon aria-hidden size={15} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[13px] font-medium text-fg">{file.name}</span>
        <span className="truncate text-[12px] text-fg-muted">{t("meta", { kind: t(`kinds.${kind}`), size })}</span>
      </span>
    </div>
  )
}

/** The files that went with a question, above it. */
export const AssistantFiles = ({ files }: { files: AssistantFile[] }) => {
  const t = useTranslations("assistantChat.files")

  return (
    <ul aria-label={t("label")} className="flex max-w-[85%] flex-wrap justify-end gap-2 self-end">
      {files.map((file, index) => (
        <li key={`${file.name}-${index}`} className="max-w-60">
          <AssistantFileCard file={file} />
        </li>
      ))}
    </ul>
  )
}
