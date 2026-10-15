"use client"

import { Heart } from "lucide-react"
import { useTranslations } from "next-intl"

type FavoriteButtonProps = {
  active: boolean
  onToggle: () => void
}

/** A heart that adds to or removes from favourites. */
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
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
    >
      <Heart
        aria-hidden
        strokeWidth={2}
        className={`size-5 transition-colors ${active ? "fill-red-500 text-red-500" : "text-zinc-500 dark:text-zinc-400"}`}
      />
    </button>
  )
}
