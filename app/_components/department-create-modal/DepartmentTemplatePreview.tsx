import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { StatusDot, type StatusDotTone } from "@/app/_components/status-dot/StatusDot"

type SetupType = { name: string, detail?: string }
type SetupField = { name: string, kind: string }

// MOCK: the API doesn't expose a department's statuses, types or fields yet, so every template
// previews the same placeholder setup (the `mockSetup` messages), with a tone per status.
const MOCK_STATUS_TONES: StatusDotTone[] = ["accent", "accent", "warning", "success"]

const PreviewSection = ({ title, children }: { title: string, children: ReactNode }) => (
  <section className="flex flex-col gap-2">
    <h3 className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">{title}</h3>
    {children}
  </section>
)

/** The right-hand column of the create-department modal: what starting from `departmentName` sets up. */
export const DepartmentTemplatePreview = ({ departmentName }: { departmentName: string }) => {
  const t = useTranslations("departmentCreateModal")
  const statuses = t.raw("mockSetup.statuses") as string[]
  const types = t.raw("mockSetup.types") as SetupType[]
  const fields = t.raw("mockSetup.fields") as SetupField[]
  const alsoSet = t.raw("mockSetup.alsoSet") as string[]

  return (
    <aside
      aria-live="polite"
      className="flex flex-col gap-4 rounded-xl border border-black/8 bg-black/[.02] p-4 dark:border-white/[.145] dark:bg-white/[.03]"
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold text-black dark:text-zinc-50">{t("preview.title")}</h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("preview.hint")}</span>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("preview.basedOn", { name: departmentName })}</p>
      </div>

      <PreviewSection title={t("preview.statuses")}>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((status, index) => (
            <span
              key={status}
              className="rounded-full border border-black/8 px-2 py-0.5 dark:border-white/[.145]"
            >
              <StatusDot tone={MOCK_STATUS_TONES[index]}>{status}</StatusDot>
            </span>
          ))}
        </div>
      </PreviewSection>

      <PreviewSection title={t("preview.types")}>
        <ul className="flex flex-col gap-1.5">
          {types.map((type) => (
            <li
              key={type.name}
              className="flex items-center gap-2 rounded-lg border border-black/8 px-2.5 py-2 dark:border-white/[.145]"
            >
              <Chip>{type.name}</Chip>
              {type.detail && <span className="text-xs text-zinc-500 dark:text-zinc-400">{type.detail}</span>}
            </li>
          ))}
        </ul>
      </PreviewSection>

      <PreviewSection title={t("preview.fields")}>
        <ul className="flex flex-col gap-1.5">
          {fields.map((field) => (
            <li
              key={field.name}
              className="flex items-center justify-between gap-3 rounded-lg border border-black/8 px-2.5 py-2 text-sm dark:border-white/[.145]"
            >
              <span className="text-black dark:text-zinc-50">{field.name}</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{field.kind}</span>
            </li>
          ))}
        </ul>
      </PreviewSection>

      <PreviewSection title={t("preview.alsoSet")}>
        <div className="flex flex-wrap gap-1.5">
          {alsoSet.map((item) => (
            <Chip key={item}>{item}</Chip>
          ))}
        </div>
      </PreviewSection>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("preview.footnote")}</p>
    </aside>
  )
}
