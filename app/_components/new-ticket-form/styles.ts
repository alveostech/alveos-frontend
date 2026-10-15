import { CREATE_TYPES } from "@/app/_components/new-issue-modal/NewIssueModal"
import { OPTION_CHIP_CLASSES } from "@/app/_components/option-chip/OptionChip"

export type CreateType = (typeof CREATE_TYPES)[number]

export const TYPE_COLORS: Record<CreateType, string> = {
  incident: "#C92A2A",
  service_request: "#2F9E44",
  question: "#7048E8",
}

/** Who answers external tickets — a fixture until the backend serves the teams. */
export const RESPONDING_TEAM = "Customer support"

/*
 * Calypso look, always light — also when the app is dark: the drawer, the type menu,
 * the buttons and the checkbox are restyled from outside, so the rest of the app keeps its own.
 */
export const PANEL_CLASSES = [
  "scheme-light border-transparent! bg-[#F2F5F5]! text-sm text-[#12201F]!",
  "[&_header]:border-[#E3E9E8]! [&_header]:bg-white [&_h2]:text-[#12201F]",
  "[&_header_button]:text-[#3D504E]! [&_header_button:hover]:bg-black/5!",
  // The body: the form sets its own padding.
  "[&>div>div]:p-0",
].join(" ")
export const TYPE_MENU_CLASSES = [
  "[&_[role=menu]]:border-[#DCE4E3]! [&_[role=menu]]:bg-white!",
  "[&_[role=menuitem]]:text-[13px]! [&_[role=menuitem]]:text-[#12201F]! [&_[role=menuitem]:hover]:bg-[#F2F5F5]! [&_[role=menuitem]:focus]:bg-[#F2F5F5]!",
].join(" ")
export const TYPE_TRIGGER_CLASSES = `${OPTION_CHIP_CLASSES} border-[#DCE4E3]! bg-white! px-2.5! font-normal! text-[#12201F]! hover:bg-[#F2F5F5]!`
export const CHECKBOX_CLASSES = "[&_label>span:last-child]:text-[13px]! [&_label>span:last-child]:text-[#12201F]! [&_svg]:text-white!"
export const CARD_CLASSES = "rounded-[14px] border border-[#DCE4E3] bg-white"
export const CARD_TITLE_CLASSES = "text-[15px] font-semibold text-[#12201F]"
export const LINK_CLASSES =
  "shrink-0 cursor-pointer rounded px-1 text-[13px] text-[#0B6670] hover:text-[#07474E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
export const FIELD_CLASSES =
  "rounded-lg border border-[#DCE4E3] bg-white text-[#12201F] outline-none hover:border-[#C9D4D3] focus:border-[#0B6670] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
export const ERROR_TEXT_CLASSES = "text-[12.5px] text-[#B3261E]"
