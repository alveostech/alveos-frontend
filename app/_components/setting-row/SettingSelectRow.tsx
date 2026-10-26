import { Select } from "@/app/_components/input/Select"
import { SettingRow } from "./SettingRow"

type SettingSelectRowProps<T extends string> = {
  id: string
  label: string
  description?: string
  value: T
  onChange: (value: T) => void
  options: { value: T, label: string }[]
}

/** A `SettingRow` whose control is a select. */
export const SettingSelectRow = <T extends string>({
  id,
  label,
  description,
  value,
  onChange,
  options,
}: SettingSelectRowProps<T>) => (
  <SettingRow htmlFor={id} label={label} description={description}>
    <div className="w-full sm:w-72">
      <Select id={id} size="sm" value={value} onChange={(next) => onChange(next as T)} options={options} />
    </div>
  </SettingRow>
)
