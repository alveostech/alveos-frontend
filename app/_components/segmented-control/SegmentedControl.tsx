"use client"

export type SegmentedControlItem<Value extends string> = { value: Value, label: string }

type SegmentedControlProps<Value extends string> = {
  /** Unique on the page: the radios' `name` and the prefix of their ids. */
  name: string
  /** Names the choice for screen readers; it is not shown. */
  label: string
  items: SegmentedControlItem<Value>[]
  value: Value
  onChange: (value: Value) => void
  className?: string
}

/**
 * A choice between a few options shown side by side, the picked one filled in —
 * e.g. who sees a comment. Real radio inputs underneath, so arrow keys and
 * screen readers behave as for any radio group.
 */
export const SegmentedControl = <Value extends string>({
  name,
  label,
  items,
  value,
  onChange,
  className,
}: SegmentedControlProps<Value>) => (
  <fieldset className={`inline-flex rounded-lg border border-black/8 p-0.5 dark:border-[#2a2a31] ${className ?? ""}`}>
    <legend className="sr-only">{label}</legend>
    {items.map((item) => {
      const id = `${name}-${item.value}`
      return (
        <span key={item.value} className="flex">
          <input
            type="radio"
            id={id}
            name={name}
            value={item.value}
            checked={item.value === value}
            onChange={() => onChange(item.value)}
            className="peer sr-only"
          />
          <label
            htmlFor={id}
            className="flex h-7 cursor-pointer items-center rounded-md px-2.5 text-xs font-medium whitespace-nowrap text-zinc-500 transition-colors peer-checked:bg-black/[.06] peer-checked:text-black peer-focus-visible:outline-2 peer-focus-visible:outline-black hover:text-black dark:text-zinc-400 dark:peer-checked:bg-white/10 dark:peer-checked:text-zinc-50 dark:peer-focus-visible:outline-zinc-50 dark:hover:text-zinc-50"
          >
            {item.label}
          </label>
        </span>
      )
    })}
  </fieldset>
)
