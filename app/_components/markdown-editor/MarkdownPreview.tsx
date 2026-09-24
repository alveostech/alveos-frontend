"use client"

import Markdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { useTranslations } from "next-intl"

type MarkdownPreviewProps = {
  children: string
  /** Shown when `children` is blank. */
  emptyMessage?: string
  className?: string
}

/** Renders Markdown (GFM) as styled prose. Raw HTML in the source is not
 * rendered, so user content is safe to pass as-is. */
export const MarkdownPreview = ({
  children,
  emptyMessage,
  className,
}: MarkdownPreviewProps) => {
  const t = useTranslations("markdownEditor")

  return (
    <div
      className={`prose prose-sm prose-zinc max-w-none break-words dark:prose-invert ${className ?? ""}`}
    >
      {children.trim() ? (
        <Markdown remarkPlugins={[remarkGfm]}>{children}</Markdown>
      ) : (
        <p className="text-zinc-400 dark:text-zinc-600">
          {emptyMessage ?? t("empty")}
        </p>
      )}
    </div>
  )
}
