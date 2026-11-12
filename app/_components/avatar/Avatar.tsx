import type { UserPublicSchema } from "@/sdk/api"

/** A user's saved colour (the API's `AVATAR_COLOR`). */
export type AvatarColor = UserPublicSchema["avatarColor"]

export const AVATAR_COLOR_CLASSES: Record<AvatarColor, string> = {
  BLUE: "bg-blue-600",
  CYAN: "bg-cyan-700",
  VIOLET: "bg-violet-600",
  PINK: "bg-pink-600",
  EMERALD: "bg-emerald-700",
  ORANGE: "bg-orange-600",
  SKY: "bg-sky-700",
  PURPLE: "bg-purple-700",
}

export const AVATAR_COLORS = Object.keys(AVATAR_COLOR_CLASSES) as AvatarColor[]

export type AvatarSize = "sm" | "md" | "trigger" | "lg" | "xl" | "2xl"

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-5 text-[11px]",
  md: "size-7 text-[11px]",
  // e.g. the user menu's trigger
  trigger: "size-[30px] text-[11px] font-bold!",
  lg: "size-8 text-xs",
  // e.g. the user menu's header
  xl: "size-10 text-sm",
  // e.g. a profile header
  "2xl": "size-14 text-lg",
}

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "?"

/** For people without a saved colour (e.g. mock data): same name, same colour. */
const colorOf = (name: string): AvatarColor => {
  let hash = 0
  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

type AvatarProps = {
  name: string
  /** The user's saved colour; without one, it's derived from the name. */
  color?: AvatarColor
  size?: AvatarSize
  /** The name is already shown next to it: screen readers skip the avatar. */
  decorative?: boolean
}

export const Avatar = ({ name, color, size = "sm", decorative = false }: AvatarProps) => (
  <span
    title={decorative ? undefined : name}
    aria-hidden={decorative || undefined}
    className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-zinc-950 ${SIZE_CLASSES[size]} ${AVATAR_COLOR_CLASSES[color ?? colorOf(name)]}`}
  >
    <span aria-hidden="true">{initialsOf(name)}</span>
    {!decorative && <span className="sr-only">{name}</span>}
  </span>
)

type AvatarStackProps = {
  names: string[]
  /** Saved avatar colours, in the same order as `names`; a missing one is derived from the name. */
  colors?: (AvatarColor | undefined)[]
  size?: AvatarSize
  /** Avatars shown at most; the rest fold into a "+N" bubble naming them on hover. */
  max?: number
}

/** Overlapping avatars, e.g. an issue's assignees. */
export const AvatarStack = ({ names, colors, size = "sm", max }: AvatarStackProps) => {
  if (names.length === 0) {
    return null
  }
  const shown = max === undefined ? names : names.slice(0, max)
  const hidden = names.slice(shown.length)
  return (
    <span className="flex -space-x-1.5">
      {shown.map((name, index) => (
        <Avatar key={name} name={name} color={colors?.[index]} size={size} />
      ))}
      {hidden.length > 0 && (
        <span
          title={hidden.join(", ")}
          className={`inline-grid shrink-0 place-items-center rounded-full bg-zinc-100 font-semibold text-zinc-600 ring-2 ring-white dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-950 ${SIZE_CLASSES[size]}`}
        >
          +{hidden.length}
        </span>
      )}
    </span>
  )
}