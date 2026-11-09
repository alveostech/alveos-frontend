/** Alvy's side panels, open or closed: a card apart from the screen's edges, with the same surface as the sidebar. */
export const ALVY_PANEL_CARD = "my-2 mr-2 rounded-3xl border border-sidebar-card-border bg-linear-to-b from-sidebar-card to-sidebar-bg"

// `Button` already sets these properties, and its own classes aren't merged: hence the `!`.

// The closed panels' rows take the sidebar's sizes and icons: as tall as its logo and Ask Alvy, or as its entries.
const ALVY_RAIL_ICON = "[&_svg]:size-5 [&_svg]:stroke-[1.8]"
export const ALVY_RAIL_LARGE = `h-10! w-10! ${ALVY_RAIL_ICON}`
export const ALVY_RAIL_ENTRY = `h-9! w-9! ${ALVY_RAIL_ICON}`

/** A ghost `Button` of these panels: on hover like a sidebar entry, and golden while pressed. */
export const ALVY_PANEL_BUTTON =
  "rounded-xl! hover:border-sidebar-card-border hover:bg-sidebar-active hover:text-sidebar-user-name! dark:hover:border-white/12 dark:hover:bg-[linear-gradient(180deg,#313136,#18181b)] dark:hover:text-white! active:border-sidebar-accent/55 dark:active:bg-[linear-gradient(180deg,#2a2a2e_0%,#141416_100%)] active:shadow-[0_0_0_3px_rgb(245_211_59/0.10),0_0_22px_rgb(245_211_59/0.18)]"
