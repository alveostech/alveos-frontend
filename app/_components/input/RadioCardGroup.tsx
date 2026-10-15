import { ReactNode } from "react"

export type RadioCardItem<Value extends string> = {
  value: Value
  label: ReactNode
  caption?: ReactNode
  disabled?: boolean
}

type RadioCardGroupProps<Value extends string> = {
  name: string
  items: RadioCardItem<Value>[]
  value?: Value
  onChange?: (value: Value) => void
  label?: ReactNode
}

/**
 * A `RadioGroup` laid out as cards side by side, each with a title and a caption —
 * for a few options that need a line of explanation. Stacks on narrow screens.
 */
export const RadioCardGroup = <Value extends string>({
  name,
  items,
  value,
  onChange,
  label,
}: RadioCardGroupProps<Value>) => (
  <fieldset className="flex flex-col gap-2">
    {label && <legend className="mb-2 text-[13px] font-semibold text-[#12201F]">{label}</legend>}
    <div className="grid gap-2 sm:auto-cols-fr sm:grid-flow-col">
      {items.map((item) => {
        const id = `${name}-${item.value}`
        return (
          <label
            key={item.value}
            htmlFor={id}
            className={`flex min-h-16 items-start gap-2.5 rounded-[10px] select-none border-[1.5px] border-[#DCE4E3] bg-white p-3 transition-colors has-checked:border-[#0B6670] has-checked:bg-[#F3FAF9] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0B6670] ${
              item.disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:not-has-checked:border-[#C9D4D3]"
            }`}
          >
            <input
              type="radio"
              id={id}
              name={name}
              value={item.value}
              checked={value === item.value}
              onChange={() => onChange?.(item.value)}
              disabled={item.disabled}
              className="mt-0.5 size-4 shrink-0 cursor-pointer appearance-none rounded-full border-[1.5px] border-[#8A9A98] bg-white transition-[border-width,border-color] checked:border-[5px] checked:border-[#0B6670] focus-visible:outline-none disabled:cursor-not-allowed"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-semibold text-[#12201F]">{item.label}</span>
              {item.caption && <span className="text-[12.5px] text-[#4F6260]">{item.caption}</span>}
            </span>
          </label>
        )
      })}
    </div>
  </fieldset>
)
