import type { ReactNode } from "react"

type SettingRowProps = {
  /** Id of the control, so the label is attached to it. */
  htmlFor: string
  label: string
  description?: string
  /** The control, on the right. */
  children: ReactNode
}

/** One setting: label and description on the left, its control on the right. Stack them inside a `SectionCard`. */
export const SettingRow = ({ htmlFor, label, description, children }: SettingRowProps) => (
  <div className="flex flex-col gap-3 border-t border-black/8 py-3 first:border-t-0 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6 dark:border-white/[.145]">
    <div className="flex min-w-0 flex-col gap-0.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-black dark:text-zinc-50">{label}</label>
      {description && <p className="text-xs text-zinc-500 dark:text-zinc-400">{description}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
)
