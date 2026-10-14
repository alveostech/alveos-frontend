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

export type AvatarSize = "sm" | "md" | "lg" | "xl" | "2xl"

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-5 text-[9px]",
  md: "size-7 text-[11px]",
  // e.g. the user menu's trigger
  lg: "size-8 text-xs",
  // e.g. the user menu's header
  xl: "size-10 text-sm",
  // e.g. a profile header
  "2xl": "size-14 text-lg",
}

/** The ring separates overlapping avatars, so it takes the colour of the surface behind them. */
export type AvatarRing = "page" | "card" | "none"

const RING_CLASSES: Record<AvatarRing, string> = {
  page: "ring-2 ring-white dark:ring-zinc-950",
  card: "ring-2 ring-white dark:ring-[#141417]",
  none: "",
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

/** Overlapping avatars, e.g. an issue's assignees. */
export const AvatarStack = ({ names, size = "sm" }: { names: string[], size?: AvatarSize }) => {
  if (names.length === 0) {
    return null
  }
  return (
    <span className="flex -space-x-1.5">
      {names.map((name) => (
        <Avatar key={name} name={name} size={size} />
      ))}
    </span>
  )
}
