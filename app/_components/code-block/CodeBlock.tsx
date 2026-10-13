"use client"

import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

type CodeBlockProps = {
  /** The code, shown as-is and copied verbatim. */
  code: string
  /** Above the code — e.g. a file path. Not translated when it's a path. */
  label?: string
  /** A single line (a URL, a command): no header, the copy button sits inline. */
  inline?: boolean
}

// How long the button shows it copied.
const COPIED_MS = 2000

/** Monospace code with a button that copies it. */
export const CodeBlock = ({ code, label, inline = false }: CodeBlockProps) => {
  const t = useTranslations("codeBlock")
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!copied) {
      return
    }
    const timeout = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timeout)
  }, [copied])

  const copy = () => {
    setFailed(false)
    // Unavailable outside secure contexts, or when the browser denies it.
    void navigator.clipboard
      .writeText(code)
      .then(() => setCopied(true))
      .catch(() => setFailed(true))
  }

  const copyButton = (
    <Button
      variant="ghost"
      size="sm"
      square
      icon={copied ? Check : Copy}
      onClick={copy}
      aria-label={label ? t("copyLabel", { label }) : t("copy")}
      title={t("copy")}
    />
  )

  return (
    <div className="min-w-0 rounded-lg border border-black/8 bg-black/[.03] dark:border-white/[.145] dark:bg-white/[.04]">
      {inline ? (
        <div className="flex items-center gap-2 py-1 pr-1 pl-3">
          <code className="min-w-0 flex-1 truncate font-mono text-sm text-black dark:text-zinc-50">{code}</code>
          {copyButton}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 border-b border-black/8 py-1 pr-1 pl-3 dark:border-white/[.145]">
            <span className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">{label}</span>
            {copyButton}
          </div>
          <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed text-black dark:text-zinc-50">
            <code>{code}</code>
          </pre>
        </>
      )}
      <p role="status" className="sr-only">
        {copied ? t("copied") : ""}
      </p>
      {failed && (
        <p role="alert" className="px-3 pb-2 text-xs text-red-600 dark:text-red-400">
          {t("copyError")}
        </p>
      )}
    </div>
  )
}
