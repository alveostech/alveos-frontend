"use client"

import { Heart } from "lucide-react"
import { useTranslations } from "next-intl"

type FavoriteButtonProps = {
  active: boolean
  onToggle: () => void
}

/** A heart that adds to or removes from favourites. Always light. */
export const FavoriteButton = ({ active, onToggle }: FavoriteButtonProps) => {
  const t = useTranslations("favoriteButton")
  const label = active ? t("remove") : t("add")

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-[10px] transition-colors hover:bg-[#F2F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
    >
      <Heart
        aria-hidden
        strokeWidth={2}
        className={`size-[22px] transition-colors ${active ? "fill-[#E03131] text-[#E03131]" : "text-[#4F6260]"}`}
      />
    </button>
  )
}
