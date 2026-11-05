/** The mark of the button opening and closing the sidebar: a panel with a line marking its left side, outlined like the entries' icons. */
export const SidebarToggleIcon = ({ className = "" }: { className?: string }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
  >
    <rect x="3" y="3" width="18" height="18" rx="3.5" />
    <path d="M9 3v18" />
  </svg>
)
