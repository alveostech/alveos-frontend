/** A round button astride a card's right edge, level with its first row, that opens and closes it. The card must be `relative`. */
export const EDGE_TOGGLE =
  "absolute top-5 -right-4 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full border border-sidebar-card-border bg-sidebar-card text-sidebar-text transition-colors duration-150 hover:bg-sidebar-active hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-user-name"

/** The current page's entry: the tree view's selected node, a flat neutral fill. */
export const SIDEBAR_CURRENT = "border-transparent bg-white/10"

/**
 * An entry's colours, the tree view's: a faint fill on hover, a stronger one when it's the current page.
 * Always bordered (transparent), so the content doesn't shift.
 */
export const sidebarEntryColors = (active: boolean) =>
  `border transition-[background-color,color] duration-150 ${
    active
      ? `font-medium text-white ${SIDEBAR_CURRENT}`
      : "border-transparent text-sidebar-text hover:bg-white/[.04]"
  }`
