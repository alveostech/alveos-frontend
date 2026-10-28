import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { StatusDot, type StatusDotTone } from "@/app/_components/status-dot/StatusDot"
import type { DepartmentTemplatePreset } from "@/app/_lib/issues/department-templates"
import type { IssueStatusKind } from "@/app/_lib/issues/types"

const KIND_TONES: Record<IssueStatusKind, StatusDotTone> = {
  OPEN: "accent",
  WAITING: "warning",
  DONE: "success",
}

const PreviewSection = ({ title, children }: { title: string, children: ReactNode }) => (
  <section className="flex flex-col gap-2">
    <h3 className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">{title}</h3>
    {children}
  </section>
)

/** The right-hand column of the create-department modal: what starting from the `templateName` preset sets up. */
export const DepartmentTemplatePreview = ({ templateName, preset }: { templateName: string, preset: DepartmentTemplatePreset }) => {
  const t = useTranslations("departmentCreateModal")
  const tTemplates = useTranslations("departmentTemplates")
  const alsoSet = t.raw("preview.alsoSetItems") as string[]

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
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("preview.basedOn", { name: templateName })}</p>
      </div>

      <PreviewSection title={t("preview.statuses")}>
        <div className="flex flex-wrap gap-1.5">
          {preset.statuses.map((status) => (
            <span
              key={status.key}
              className="rounded-full border border-black/8 px-2 py-0.5 dark:border-white/[.145]"
            >
              <StatusDot tone={KIND_TONES[status.kind]}>{tTemplates(`statuses.${status.key}`)}</StatusDot>
            </span>
          ))}
        </div>
      </PreviewSection>

      <PreviewSection title={t("preview.types")}>
        <ul className="flex flex-col gap-1.5">
          {preset.types.map((type) => (
            <li
              key={type.key}
              className="flex items-center gap-2 rounded-lg border border-black/8 px-2.5 py-2 dark:border-white/[.145]"
            >
              <Chip>{tTemplates(`types.${type.key}`)}</Chip>
              {type.customer && <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("preview.customerType")}</span>}
            </li>
          ))}
        </ul>
      </PreviewSection>

      {/* templates seed no custom fields: they're added from the department's settings */}
      <PreviewSection title={t("preview.fields")}>
        <span className="text-sm text-zinc-500 dark:text-zinc-400">{t("preview.noFields")}</span>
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
