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
  /** Cards per row (1 stacks them); omitted, they all sit in a single row. */
  columns?: 1 | 2
  /** Makes the group optional: clicking the checked card again calls this to clear the choice. */
  onDeselect?: () => void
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
  columns,
  onDeselect,
}: RadioCardGroupProps<Value>) => (
  <fieldset className="flex flex-col gap-2">
    {label && <legend className="mb-2 text-sm font-medium text-black dark:text-zinc-50">{label}</legend>}
    <div
      className={`grid gap-2 ${
        columns === 1 ? "" : columns === 2 ? "sm:grid-cols-2" : "sm:auto-cols-fr sm:grid-flow-col"
      }`}
    >
      {items.map((item) => {
        const id = `${name}-${item.value}`
        return (
          <label
            key={item.value}
            htmlFor={id}
            className={`flex items-start gap-2.5 rounded-lg border border-black/8 bg-white p-3 transition-colors select-none has-checked:border-black has-checked:bg-black/3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black dark:border-white/[.145] dark:bg-black dark:has-checked:border-zinc-50 dark:has-checked:bg-white/5 dark:has-focus-visible:outline-zinc-50 ${
              item.disabled
                ? "cursor-not-allowed opacity-70"
                : "cursor-pointer hover:not-has-checked:border-black/20 dark:hover:not-has-checked:border-white/30"
            }`}
          >
            <input
              type="radio"
              id={id}
              name={name}
              value={item.value}
              checked={value === item.value}
              onChange={() => onChange?.(item.value)}
              // a checked radio doesn't fire `change` when clicked again
              onClick={() => {
                if (value === item.value) {
                  onDeselect?.()
                }
              }}
              disabled={item.disabled}
              className="mt-0.5 size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-black/20 bg-white transition-[border-width,border-color] checked:border-[5px] checked:border-black focus-visible:outline-none disabled:cursor-not-allowed dark:border-white/30 dark:bg-black dark:checked:border-zinc-50"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium text-black dark:text-zinc-50">{item.label}</span>
              {item.caption && <span className="text-xs text-zinc-500 dark:text-zinc-400">{item.caption}</span>}
            </span>
          </label>
        )
      })}
    </div>
  </fieldset>
)
