/**
 * Light/dark icon, drawn like a lucide icon (24 grid, 2 stroke) so it sits among them.
 * Unlike lucide's `SunMoon`, the sun's arc is the moon's own circle carried on, and the rays
 * leave from that same centre, so the two halves read as one shape.
 */
export const SunMoonIcon = ({ className }: { className?: string }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Circle of radius 6 centred on (10, 14): the crescent takes its lower-left, the sun's arc its upper-right. */}
    <path d="M6.56 9.08A6 6 0 1 0 14.92 17.44A6.85 6.85 0 0 1 6.56 9.08Z" />
    <path d="M11.04 8.09A6 6 0 0 1 15.91 12.96" />
    <path d="M11.48 5.63L11.82 3.66M16.01 7.99L17.42 6.58M18.37 12.52L20.34 12.18" />
  </svg>
)
