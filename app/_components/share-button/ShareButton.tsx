"use client"

import { useEffect, useState } from "react"
import { Check, Share2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

const COPIED_FOR_MS = 2000

type ShareButtonProps = {
  /** Path of the page to share, e.g. `/dashboard/projects/1`. */
  href: string
}

/** An icon-only "Share" in a page header, its square filled on hover (white on the dark theme): copies the page's link, then confirms it for a moment. */
export const ShareButton = ({ href }: ShareButtonProps) => {
  const t = useTranslations("shareButton")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) {
      return
    }
    const timeout = setTimeout(() => setCopied(false), COPIED_FOR_MS)
    return () => clearTimeout(timeout)
  }, [copied])

  const copy = () => void navigator.clipboard.writeText(`${window.location.origin}${href}`).then(() => setCopied(true))

  const label = copied ? t("linkCopied") : t("share")

  return (
    <Button
      variant="ghost"
      size="sm"
      square
      icon={copied ? Check : Share2}
      aria-label={label}
      title={label}
      onClick={copy}
      className="hover:border-black! hover:bg-black! hover:text-white! dark:hover:border-zinc-50! dark:hover:bg-zinc-50! dark:hover:text-black!"
    />
  )
}
