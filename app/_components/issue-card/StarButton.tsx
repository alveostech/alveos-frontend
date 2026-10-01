"use client"

import { Heart } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

type StarButtonProps = {
  starred: boolean
  onToggle: () => void
  size?: "sm" | "md"
  /** Dims the heart until the card around it is hovered (needs a `group` ancestor). */
  subtle?: boolean
}

/** Adds an issue to, or removes it from, the viewer's favourites. */
export const StarButton = ({ starred, onToggle, size = "sm", subtle = false }: StarButtonProps) => {
  const t = useTranslations("issueCard")
  const label = starred ? t("unstar") : t("star")
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={starred}
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
      onKeyDown={(event) => event.stopPropagation()}
      className={`px-0! ${size === "sm" ? "size-5! rounded!" : "size-8!"} ${
        starred
          ? "text-rose-500!"
          : `text-zinc-400! ${subtle ? "opacity-60 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100" : ""}`
      }`}
    >
      <Heart size={size === "sm" ? 13 : 17} fill={starred ? "currentColor" : "none"} aria-hidden="true" />
    </Button>
  )
}
