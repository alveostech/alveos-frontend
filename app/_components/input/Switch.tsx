import { useId, type ReactNode } from "react"

type SwitchButtonProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  id?: string
  /** Id of the element naming the switch, when it isn't labelled with `<label htmlFor>`. */
  labelledBy?: string
  describedBy?: string
  /** `accent` is the yellow, dark-only switch of the home dashboard. */
  tone?: SwitchTone
}

export type SwitchTone = "default" | "accent"

const TRACK_TONE_CLASSES: Record<SwitchTone, { on: string, off: string }> = {
  default: { on: "bg-black dark:bg-zinc-50", off: "bg-zinc-300 dark:bg-zinc-700" },
  accent: { on: "bg-[#f6e04a]", off: "bg-[#3a3a40]" },
}

const KNOB_TONE_CLASSES: Record<SwitchTone, string> = {
  default: "bg-white shadow-sm dark:bg-black",
  accent: "bg-[#18181b]",
}

/** The bare toggle, for a row that draws its own label, e.g. a `SettingRow`. */
export const SwitchButton = ({ checked, onChange, disabled = false, id, labelledBy, describedBy, tone = "default" }: SwitchButtonProps) => (
  <button
    type="button"
    role="switch"
    id={id}
    aria-checked={checked}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-150 disabled:cursor-not-allowed ${
      checked ? TRACK_TONE_CLASSES[tone].on : TRACK_TONE_CLASSES[tone].off
    }`}
  >
    <span
      className={`size-5 rounded-full transition-transform duration-150 ${KNOB_TONE_CLASSES[tone]} ${
        checked ? "translate-x-4" : "translate-x-0"
      }`}
    />
  </button>
)

type SwitchProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  /** Under the label: what turning it on or off does. */
  description?: ReactNode
  disabled?: boolean
}

/**
 * An on/off setting that applies as soon as it's flipped: label (and description) on the left,
 * the switch on the right. For a choice submitted with a form, use `Checkbox` instead.
 */
export const Switch = ({ checked, onChange, label, description, disabled = false }: SwitchProps) => {
  const labelId = useId()
  const descriptionId = useId()

  return (
    <div className={`flex items-center justify-between gap-4 ${disabled ? "opacity-70" : ""}`}>
      <div className="flex flex-col gap-0.5">
        <span id={labelId} className="text-sm font-medium text-black dark:text-zinc-50">{label}</span>
        {description && (
          <span id={descriptionId} className="text-sm text-zinc-600 dark:text-zinc-400">{description}</span>
        )}
      </div>
      <SwitchButton
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        labelledBy={labelId}
        describedBy={description ? descriptionId : undefined}
      />
    </div>
  )
}
