import { SwitchButton } from "@/app/_components/input/Switch"
import { SettingRow } from "./SettingRow"

type SettingSwitchRowProps = {
  id: string
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

/** A `SettingRow` whose control is an on/off switch. */
export const SettingSwitchRow = ({ id, label, description, checked, onChange }: SettingSwitchRowProps) => (
  <SettingRow htmlFor={id} label={label} description={description}>
    <SwitchButton id={id} checked={checked} onChange={onChange} />
  </SettingRow>
)
