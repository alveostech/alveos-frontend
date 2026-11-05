"use client"

import { useEffect, useId, useRef } from "react"

export type AlvyOrbState = "idle" | "thinking" | "done" | "still"

type AlvyOrbProps = {
  state?: AlvyOrbState
  /** Width and height, in pixels. */
  size?: number
}

/** How much faster each animation runs while Alvy works; the animations live in globals.css. */
const THINKING_RATES: Record<string, number> = {
  "alvy-orb-spin": 3,
  "alvy-orb-breathe": 4 / 1.2,
}

/**
 * Alvy's sphere: a yellow core in a grey globe crossed by energy lines. They turn slowly and the core
 * breathes; `thinking` speeds them up, `done` stops them where they are and flashes the core once, `still`
 * stops them without the flash. Static with reduced motion. Decorative.
 */
export const AlvyOrb = ({ state = "idle", size = 240 }: AlvyOrbProps) => {
  const svgRef = useRef<SVGSVGElement>(null)
  // useId's value isn't safe inside url(#…).
  const id = useId().replace(/[^a-zA-Z0-9]/g, "")
  const c = size / 2
  const r = 0.3 * size

  // Through the playback rate: changing a running animation's duration in CSS would make it jump.
  useEffect(() => {
    for (const animation of svgRef.current?.getAnimations({ subtree: true }) ?? []) {
      const rate = animation instanceof CSSAnimation ? THINKING_RATES[animation.animationName] : undefined
      if (rate) {
        animation.updatePlaybackRate(state === "thinking" ? rate : 1)
      }
    }
  }, [state])

  return (
    <svg
      ref={svgRef}
      aria-hidden
      data-state={state}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      stroke="none"
      className="alvy-orb shrink-0"
    >
      <defs>
        {/* The stops are 30% over the idle look: `.alvy-orb-halo` brings them down, except while thinking. */}
        <radialGradient id={`${id}halo`}>
          <stop offset="0%" stopColor="#a1a1aa" stopOpacity={0.715} />
          <stop offset="45%" stopColor="#a1a1aa" stopOpacity={0.234} />
          <stop offset="100%" stopColor="#a1a1aa" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}body`} cx="55%" cy="55%" r="60%">
          <stop offset="0%" stopColor="#3a3a40" stopOpacity={0.85} />
          <stop offset="55%" stopColor="#3a3a40" stopOpacity={0.85} />
          <stop offset="90%" stopColor="#3a3a40" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#d4d4d8" stopOpacity={0.95} />
        </radialGradient>
        {/* The yellow of the body, on its own so that it can breathe. */}
        <radialGradient id={`${id}core`}>
          <stop offset="0%" stopColor="#f5d33b" stopOpacity={0.95} />
          <stop offset="100%" stopColor="#f5d33b" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}reflection`} cx="32%" cy="28%" r="40%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.75} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
        <filter id={`${id}blur`} filterUnits="userSpaceOnUse" x={0} y={0} width={size} height={size}>
          <feGaussianBlur stdDeviation={0.05 * size} />
        </filter>
        <filter id={`${id}glow`} filterUnits="userSpaceOnUse" x={0} y={0} width={size} height={size}>
          <feGaussianBlur stdDeviation={0.012 * size} result="blurred" />
          <feMerge>
            <feMergeNode in="blurred" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={`${id}clip`}>
          <circle cx={c} cy={c} r={r} />
        </clipPath>
      </defs>

      <circle className="alvy-orb-halo" cx={c} cy={c} r={0.5 * size} fill={`url(#${id}halo)`} />
      <circle cx={c} cy={c} r={r * 1.05} fill="#d4d4d8" fillOpacity={0.55} filter={`url(#${id}blur)`} />
      <circle cx={c} cy={c} r={r} fill={`url(#${id}body)`} />

      <g clipPath={`url(#${id}clip)`}>
        <g className="alvy-orb-flash">
          <circle className="alvy-orb-core" cx={c + 0.1 * r} cy={c + 0.1 * r} r={0.66 * r} fill={`url(#${id}core)`} />
        </g>
      </g>

      <g clipPath={`url(#${id}clip)`} filter={`url(#${id}glow)`} fill="none" stroke="#f5d33b" strokeLinecap="round">
        <g className="alvy-orb-curves">
          <path
            d={`M${c - 0.95 * r} ${c + 0.15 * r}C${c - 0.3 * r} ${c - 0.9 * r} ${c + 0.5 * r} ${c - 0.6 * r} ${c + 0.95 * r} ${c + 0.25 * r}`}
            strokeWidth={0.012 * size}
            strokeOpacity={0.9}
          />
          <path
            d={`M${c - 0.2 * r} ${c - r}C${c + 0.35 * r} ${c - 0.2 * r} ${c - 0.1 * r} ${c + 0.5 * r} ${c + 0.45 * r} ${c + r}`}
            strokeWidth={0.009 * size}
            strokeOpacity={0.65}
          />
        </g>
        <g className="alvy-orb-ellipse">
          <ellipse
            cx={c}
            cy={c + 0.1 * r}
            rx={0.98 * r}
            ry={0.42 * r}
            transform={`rotate(-28 ${c} ${c + 0.1 * r})`}
            strokeWidth={0.008 * size}
            strokeOpacity={0.45}
          />
        </g>
      </g>

      <circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke="#d4d4d8"
        strokeWidth={0.01 * size}
        strokeOpacity={0.9}
        filter={`url(#${id}glow)`}
      />
      <circle cx={c} cy={c} r={r} fill={`url(#${id}reflection)`} />
    </svg>
  )
}
