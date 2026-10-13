"use client"

import { useTranslations } from "next-intl"
import { AVATAR_COLORS, AVATAR_COLOR_CLASSES, initialsOf, type AvatarColor } from "./Avatar"

type AvatarColorPickerProps = {
  /** Groups the radios; must be unique on the page. */
  name: string
  /** The person's name: each swatch previews their initials in that colour. */
  personName: string
  value: AvatarColor
  onChange: (color: AvatarColor) => void
  /** Falls back to the translated "Avatar colour". */
  label?: string
  disabled?: boolean
}

/** Picks one of the avatar palette's colours — a radio group, so arrow keys move between swatches. */
export const AvatarColorPicker = ({
  name,
  personName,
  value,
  onChange,
  label,
  disabled = false,
}: AvatarColorPickerProps) => {
  const t = useTranslations("avatarColorPicker")
  const initials = initialsOf(personName)

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-black dark:text-zinc-50">{label ?? t("label")}</legend>
      <div className="flex flex-wrap gap-2">
        {AVATAR_COLORS.map((color) => (
          <label key={color} title={t(`colors.${color}`)} className="cursor-pointer has-disabled:cursor-not-allowed">
            <input
              type="radio"
              name={name}
              value={color}
              checked={value === color}
              onChange={() => onChange(color)}
              className="peer sr-only"
            />
            <span className="sr-only">{t(`colors.${color}`)}</span>
            <span
              aria-hidden="true"
              className={`grid size-9 place-items-center rounded-full text-xs font-semibold text-white ring-offset-2 ring-offset-white peer-checked:ring-2 peer-checked:ring-black peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-black peer-disabled:opacity-50 dark:ring-offset-black dark:peer-checked:ring-zinc-50 dark:peer-focus-visible:outline-zinc-50 ${AVATAR_COLOR_CLASSES[color]}`}
            >
              {initials}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
