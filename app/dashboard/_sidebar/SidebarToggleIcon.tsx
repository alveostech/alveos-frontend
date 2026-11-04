/** The mark of the button opening and closing the sidebar: a panel with its left side filled. */
export const SidebarToggleIcon = ({ className = "" }: { className?: string }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
  >
    <rect x="3" y="3" width="18" height="18" rx="3.5" />
    <path d="M3 6.5A3.5 3.5 0 0 1 6.5 3H11v18H6.5A3.5 3.5 0 0 1 3 17.5Z" fill="currentColor" />
  </svg>
)
