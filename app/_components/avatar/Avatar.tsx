const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-cyan-700",
  "bg-violet-600",
  "bg-pink-600",
  "bg-emerald-700",
  "bg-orange-600",
  "bg-sky-700",
  "bg-purple-700",
]

export type AvatarSize = "sm" | "md"

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-5 text-[9px]",
  md: "size-7 text-[11px]",
}

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "?"

/** Same name, same colour — so a person is recognisable across the page. */
const colorOf = (name: string) => {
  let hash = 0
  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

export const Avatar = ({ name, size = "sm" }: { name: string, size?: AvatarSize }) => (
  <span
    title={name}
    className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-zinc-950 ${SIZE_CLASSES[size]} ${colorOf(name)}`}
  >
    <span aria-hidden="true">{initialsOf(name)}</span>
    <span className="sr-only">{name}</span>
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
