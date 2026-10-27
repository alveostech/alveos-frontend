"use client"

import { useTranslations } from "next-intl"
import { Chip } from "@/app/_components/chip/Chip"
import { RadioCardGroup } from "@/app/_components/input/RadioCardGroup"
import { Select } from "@/app/_components/input/Select"
import { ISSUE_TYPE_SWATCH_CLASSES } from "@/app/_components/issue-type-color-picker/IssueTypeColorPicker"
import type { IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"

type IssueTypeStepProps = {
  departments: { id: number, name: string }[]
  departmentId: number
  onDepartmentChange: (departmentId: number) => void
  /** The department's types that can be picked: archived ones are left out. */
  issueTypes: IssueTypeConfig[]
  typeId: number
  onTypeChange: (typeId: number) => void
}

/** Step 1 of New issue: the home department, fixed for good, and the issue's type. */
export const IssueTypeStep = ({
  departments,
  departmentId,
  onDepartmentChange,
  issueTypes,
  typeId,
  onTypeChange,
}: IssueTypeStepProps) => {
  const t = useTranslations("newIssueModal.typeStep")

  // What the type switches on, so the choice is clear without opening the settings.
  const tagsOf = (issueType: IssueTypeConfig) => [
    ...(issueType.requester ? [t("tags.requester")] : []),
    ...(issueType.publicReplies ? [t("tags.publicReplies")] : []),
    ...(issueType.sla ? [t("tags.sla")] : []),
    t("tags.requiredFields", { count: issueType.fields.filter((field) => field.used && field.required).length }),
  ]

  return (
    <div className="flex flex-col gap-5">
      <Select
        id="new-issue-department"
        searchable
        label={t("department")}
        options={departments.map((department) => ({ value: String(department.id), label: department.name }))}
        value={String(departmentId)}
        onChange={(value) => onDepartmentChange(Number(value))}
        caption={t("departmentHint")}
      />

      {issueTypes.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noTypes")}</p>
      ) : (
        <RadioCardGroup
          name="new-issue-type"
          label={t("type")}
          columns={1}
          items={issueTypes.map((issueType) => ({
            value: String(issueType.id),
            label: (
              <span className="flex items-center gap-2">
                <span aria-hidden className={`size-3 shrink-0 rounded ${ISSUE_TYPE_SWATCH_CLASSES[issueType.color]}`} />
                {issueType.name}
              </span>
            ),
            caption: (
              <span className="mt-1 flex flex-wrap gap-1.5">
                {tagsOf(issueType).map((tag) => (
                  <Chip key={tag}>{tag}</Chip>
                ))}
              </span>
            ),
          }))}
          value={String(typeId)}
          onChange={(value) => onTypeChange(Number(value))}
        />
      )}
    </div>
  )
}
