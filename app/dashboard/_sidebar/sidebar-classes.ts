/** The card the sidebar sits in, apart from the screen's edges. No overflow clipping: the user menu's panels come out of it. */
export const SIDEBAR_CARD =
  "sticky top-2 m-2 flex h-[calc(100dvh-1rem)] flex-col rounded-3xl border border-sidebar-card-border bg-linear-to-b from-sidebar-card to-sidebar-bg"

/** Inset, so the sidebar's scrolling list doesn't clip it. */
export const SIDEBAR_FOCUS_RING = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-user-name"

/** The name beside an entry of the closed sidebar: as tall as the entry, so it's centred on the icon. */
export const SIDEBAR_LABEL = "flex h-10 w-fit items-center rounded-xl bg-sidebar-active px-3 text-[13px] font-semibold whitespace-nowrap text-white"

/** What sits beside the closed sidebar: fixed, as its scrolling list would clip it. The padding clears the sidebar's edge. */
export const SIDEBAR_BESIDE = "fixed pl-[26px]"

/** The current page's entry and Ask Alvy on its own page: the yellow says "you are here". */
export const SIDEBAR_CURRENT =
  "border-sidebar-accent/55 bg-[linear-gradient(180deg,#2a2a2e_0%,#141416_100%)] shadow-[0_0_0_3px_rgb(245_211_59/0.10),0_0_22px_rgb(245_211_59/0.18)] hover:bg-[linear-gradient(180deg,#313136,#18181b)]"

/**
 * An entry's colours: flat, with Ask Alvy's gradient and neutral border on hover but not its glow, golden and glowing when it's the current page.
 * Always bordered, so the content doesn't shift between the three.
 */
export const sidebarEntryColors = (active: boolean) =>
  `border transition-[background-color,border-color,box-shadow] duration-150 ${
    active
      ? `font-semibold text-sidebar-user-name ${SIDEBAR_CURRENT}`
      : "border-transparent text-sidebar-text hover:border-white/12 hover:bg-[linear-gradient(180deg,#313136,#18181b)] hover:text-white"
  }`
