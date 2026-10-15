/*
 * The issue detail's surfaces and text tones, in one place so every section
 * matches. Light values follow the rest of the app; dark ones the detail's design.
 */

/** A section's box. */
export const BOX = "rounded-xl border border-black/8 bg-white dark:border-[#26262c] dark:bg-[#141417]"

/** A read-only or "your turn" area, a step darker than the box around it. */
export const SUNKEN = "bg-zinc-50 dark:bg-[#111114]"

export const DIVIDER = "border-black/8 dark:border-[#222227]"

export const TITLE_TEXT = "text-black dark:text-[#f4f4f5]"

export const BODY_TEXT = "text-zinc-800 dark:text-zinc-200"

/** Field labels, meta lines. */
export const LABEL_TEXT = "text-zinc-500 dark:text-[#8b8b95]"

/** Hints and placeholders, one step quieter than labels. */
export const MUTED_TEXT = "text-zinc-400 dark:text-[#6b6b74]"

/** A section heading outside its box. */
export const SECTION_TITLE = `text-sm font-medium ${TITLE_TEXT}`

/** Turns a `secondary` Button into the detail's outlined, see-through one. */
export const OUTLINE_BUTTON = "bg-transparent! dark:border-[#2a2a31]! dark:bg-transparent! dark:hover:bg-white/5!"

/** Small dashed "+" buttons: add an assignee, a label. */
export const DASHED_BUTTON =
  "border-dashed! border-black/20! bg-transparent! text-zinc-500! dark:border-[#34343c]! dark:bg-transparent! dark:text-[#8b8b95]! dark:hover:bg-white/5!"
