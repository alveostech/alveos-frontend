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
