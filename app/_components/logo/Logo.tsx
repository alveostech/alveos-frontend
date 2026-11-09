import Link from "next/link"

// Honeycomb mark: six outer cells around a highlighted centre one, drawn on a
// pointy-top hex grid. Positions use a circumradius of 10, the cells are drawn
// slightly smaller (9) so the grid lines show as gaps.
const HEX_PATH = "M0 -9 7.79 -4.5 7.79 4.5 0 9 -7.79 4.5 -7.79 -4.5Z"

const OUTER_CELLS = [
  { x: -8.66, y: -15 },
  { x: 8.66, y: -15 },
  { x: -17.32, y: 0 },
  { x: 17.32, y: 0 },
  { x: -8.66, y: 15 },
  { x: 8.66, y: 15 },
]

type LogoMarkProps = {
  className?: string
  label?: string
}

export const LogoMark = ({ className = "size-6", label }: LogoMarkProps) => (
  <svg
    viewBox="-26 -25 52 50"
    className={`shrink-0 ${className}`}
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
  >
    <g fill="#7F6B05">
      {OUTER_CELLS.map((cell) => (
        <path
          key={`${cell.x},${cell.y}`}
          d={HEX_PATH}
          transform={`translate(${cell.x} ${cell.y})`}
        />
      ))}
    </g>
    <path d={HEX_PATH} fill="#EFC71C" />
  </svg>
)

type LogoProps = {
  /** Mark only, without the wordmark — for narrow containers. */
  collapsed?: boolean
  /** Wraps the logo in a link when set. */
  href?: string
  className?: string
}

export const Logo = ({ collapsed = false, href, className = "" }: LogoProps) => {
  const content = collapsed ? (
    <LogoMark className="size-7" label="alveos.ai" />
  ) : (
    <>
      <LogoMark className="size-7" />
      <span className="text-base font-bold tracking-tight text-black dark:text-zinc-50">
        alveos<span className="text-accent-fg dark:text-accent-fg">.ai</span>
      </span>
    </>
  )

  const classes = `flex items-center gap-2 ${className}`

  if (href) {
    return (
      <Link href={href} className={`${classes} rounded`}>
        {content}
      </Link>
    )
  }

  return <span className={classes}>{content}</span>
}
