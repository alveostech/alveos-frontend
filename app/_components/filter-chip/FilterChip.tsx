import { ChevronDown } from "lucide-react"
import { Menu, type MenuItem } from "@/app/_components/menu/Menu"

type FilterChipProps = {
  /** The trigger's id; the dropdown is labelled by it. */
  id: string
  /** The filter and its current value, e.g. "Priority: any". */
  label: string
  /** The filter's options, shown in a dropdown on click. */
  items: MenuItem[]
}

/** One filter in a filter bar: shows its current value and opens its options on click. */
export const FilterChip = ({ id, label, items }: FilterChipProps) => (
  <Menu
    id={id}
    items={items}
    trigger={{ variant: "secondary", size: "sm", icon: ChevronDown, iconPosition: "right", children: label }}
  />
)
