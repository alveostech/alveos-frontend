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
