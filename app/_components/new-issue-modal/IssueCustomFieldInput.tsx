"use client"

import { useTranslations } from "next-intl"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import type { CustomField } from "@/app/_lib/issues/use-department-issue-types"
import type { DraftFieldValue } from "./issue-draft"

type IssueCustomFieldInputProps = {
  id: string
  field: CustomField
  required: boolean
  value: DraftFieldValue | undefined
  onChange: (value: DraftFieldValue) => void
  /** The field's message when it's required and still empty. */
  error?: string
}

/** One of the type's custom fields, with the control its kind needs. Archived options can't be picked. */
export const IssueCustomFieldInput = ({ id, field, required, value, onChange, error }: IssueCustomFieldInputProps) => {
  const t = useTranslations("newIssueModal.form")
  const text = typeof value === "string" ? value : ""
  const options = field.options
    .filter((option) => !option.archived)
    .map((option) => ({ value: String(option.id), label: option.name }))

  switch (field.kind) {
    case "text":
      return (
        <Input
          id={id}
          label={field.name}
          required={required}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          error={error}
        />
      )
    case "date":
      return <DateInput id={id} label={field.name} required={required} value={text} onChange={onChange} error={error} />
    case "singleSelect":
      return (
        <Select
          id={id}
          label={field.name}
          required={required}
          options={options}
          value={text || undefined}
          onChange={onChange}
          placeholder={t("choose")}
          error={error}
        />
      )
    case "multiSelect":
      return (
        <MultiSelectSearchable
          id={id}
          label={field.name}
          required={required}
          options={options}
          values={Array.isArray(value) ? value : []}
          onChange={onChange}
          error={error}
        />
      )
  }
}
