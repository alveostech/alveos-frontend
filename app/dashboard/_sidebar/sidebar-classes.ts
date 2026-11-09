/** The card the sidebar sits in, apart from the screen's edges. No overflow clipping: the user menu's panels come out of it. */
export const SIDEBAR_CARD =
  "sticky top-2 m-2 flex h-[calc(100dvh-1rem)] flex-col rounded-3xl border border-sidebar-card-border bg-linear-to-b from-sidebar-card to-sidebar-bg"

/** Inset, so the sidebar's scrolling list doesn't clip it. */
export const SIDEBAR_FOCUS_RING = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-user-name"

/** The name beside an entry of the closed sidebar: as tall as the entry, so it's centred on the icon. */
export const SIDEBAR_LABEL = "flex h-9 w-fit items-center rounded-xl bg-sidebar-active px-3 text-[13px] font-semibold whitespace-nowrap text-sidebar-user-name dark:text-white"

/** What sits beside the closed sidebar: fixed, as its scrolling list would clip it. The padding clears the sidebar's edge. */
export const SIDEBAR_BESIDE = "fixed pl-[26px]"

export { SIDEBAR_CURRENT, sidebarEntryColors } from "@/app/_lib/entry-colors"
