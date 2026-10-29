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

/** "Share" in a page header: copies the page's link, then confirms it for a moment. */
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

  return (
    <Button variant="secondary" size="sm" icon={copied ? Check : Share2} onClick={copy}>
      {copied ? t("linkCopied") : t("share")}
    </Button>
  )
}
