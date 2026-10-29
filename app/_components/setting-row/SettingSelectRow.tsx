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

/** A `SettingRow` whose control is a select, as wide as its longest option. */
export const SettingSelectRow = <T extends string>({
  id,
  label,
  description,
  value,
  onChange,
  options,
}: SettingSelectRowProps<T>) => (
  <SettingRow htmlFor={id} label={label} description={description}>
    {/* Every label sits hidden in the same grid cell as the select, so the widest one sets its width. */}
    <div className="grid w-full sm:w-auto">
      {options.map((option) => (
        // The select's own space around the label: border and padding, then the gap and the chevron.
        <span key={option.value} aria-hidden className="invisible col-start-1 row-start-1 h-0 overflow-hidden pr-[37px] pl-[13px] text-sm whitespace-nowrap">
          {option.label}
        </span>
      ))}
      <div className="col-start-1 row-start-1">
        <Select id={id} size="sm" value={value} onChange={(next) => onChange(next as T)} options={options} />
      </div>
    </div>
  </SettingRow>
)
