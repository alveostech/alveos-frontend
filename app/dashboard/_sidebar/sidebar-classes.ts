/** Inset, so the sidebar's scrolling list doesn't clip it. */
export const SIDEBAR_FOCUS_RING = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-user-name"

/** The name beside an entry of the closed sidebar: as tall as the entry, so it's centred on the icon. */
export const SIDEBAR_LABEL = "flex h-9 w-fit items-center rounded-lg bg-sidebar-active px-3 text-[13px] font-semibold whitespace-nowrap text-white"

/** What sits beside the closed sidebar: fixed, as its scrolling list would clip it. The padding clears the sidebar's edge. */
export const SIDEBAR_BESIDE = "fixed pl-[26px]"

/** The bar beside the current page's entry, which touches the sidebar's edge, past its padding. */
export const sidebarActiveBar = (collapsed: boolean) =>
  `before:absolute before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-[3px] before:bg-sidebar-accent ${
    collapsed ? "before:-left-3.5" : "before:-left-3"
  }`

/** An entry's colours, by whether it's the current page. */
export const sidebarEntryColors = (active: boolean) =>
  active ? "bg-sidebar-active font-semibold text-white" : "text-sidebar-text hover:bg-sidebar-hover"
