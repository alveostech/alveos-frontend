/** Alvy's symbol: a four-pointed star with a plus and a small hexagon. Takes the text colour. Decorative. */
export const AlvyIcon = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M10.5 4.5C11.4 9.6 13.4 12 19 13C13.4 14 11.4 16.4 10.5 21.5C9.6 16.4 7.6 14 2 13C7.6 12 9.6 9.6 10.5 4.5Z" />
    <path d="M19.5 2V8M16.5 5H22.5" />
    <path d="M3.6 18L5.5 19.1V21.3L3.6 22.4L1.7 21.3V19.1Z" fill="currentColor" stroke="none" />
  </svg>
)
