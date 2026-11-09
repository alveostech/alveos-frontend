"use client"

import { useState, type DragEvent } from "react"
import { GripVertical, Plus, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"

/** One field of the customer form: one of the issue type's fields, or one the admin added here. */
export type PublicFormField = {
  /** The custom field's id; negative for a field added here. */
  fieldId: number
  /** The field's name; the admin types it for a field added here. */
  name: string
  /** Added here, not one of the issue type's fields: its name can be edited. */
  custom?: boolean
  required: boolean
  /** The question the customer reads; empty shows the field's name. */
  wording: string
}

type PublicFormFieldsProps = {
  /** Prefixes the ids inside. */
  id: string
  fields: PublicFormField[]
  onChange: (fields: PublicFormField[]) => void
}

/**
 * The fields of a customer form as a table: drag to reorder, whether each is
 * required and how it is worded for the customer, × to take it off.
 * "Add form field" adds an empty row to fill in.
 */
export const PublicFormFields = ({ id, fields, onChange }: PublicFormFieldsProps) => {
  const t = useTranslations("publicFormFields")
  const [dragging, setDragging] = useState<number | null>(null)

  const update = (fieldId: number, change: Partial<PublicFormField>) =>
    onChange(fields.map((field) => (field.fieldId === fieldId ? { ...field, ...change } : field)))

  const nameOf = (field: PublicFormField) => field.name.trim() || t("newField")

  // Fields added here get ids below every other one.
  const addField = () => {
    const fieldId = Math.min(0, ...fields.map((field) => field.fieldId)) - 1
    onChange([...fields, { fieldId, name: "", custom: true, required: false, wording: "" }])
  }

  // Rows reorder live while one is dragged over another.
  const handleDragOver = (event: DragEvent) => {
    if (dragging === null) {
      return
    }
    event.preventDefault()
    const row = (event.target as Element).closest<HTMLElement>("[data-field-index]")
    const index = Number(row?.dataset.fieldIndex)
    if (!row || fields[index]?.fieldId === dragging) {
      return
    }
    const moving = fields.find((field) => field.fieldId === dragging)
    if (!moving) {
      return
    }
    const rest = fields.filter((field) => field.fieldId !== dragging)
    onChange([...rest.slice(0, index), moving, ...rest.slice(index)])
  }

  return (
    <div className="flex flex-col gap-3">
      {fields.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-black/8 text-left text-xs text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
                <th className="w-6 py-2 font-normal">
                  <span className="sr-only">{t("order")}</span>
                </th>
                <th className="py-2 pr-3 font-normal">{t("field")}</th>
                <th className="py-2 pr-3 font-normal">{t("required")}</th>
                <th className="w-2/5 py-2 pr-2 font-normal">{t("wording")}</th>
                <th className="w-8 py-2 font-normal">
                  <span className="sr-only">{t("actions")}</span>
                </th>
              </tr>
            </thead>
            <tbody onDragOver={handleDragOver} onDrop={(event) => event.preventDefault()}>
              {fields.map((field, index) => (
                <tr
                  key={field.fieldId}
                  data-field-index={index}
                  className="border-b border-black/5 last:border-b-0 dark:border-white/[.08]"
                >
                  <td className="py-2">
                    <span
                      draggable
                      role="img"
                      aria-label={t("reorder", { name: nameOf(field) })}
                      title={t("reorder", { name: nameOf(field) })}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move"
                        event.dataTransfer.setData("text/plain", String(field.fieldId))
                        const row = event.currentTarget.closest("tr")
                        if (row) {
                          event.dataTransfer.setDragImage(row, 16, 16)
                        }
                        setDragging(field.fieldId)
                      }}
                      onDragEnd={() => setDragging(null)}
                      className="flex cursor-grab text-zinc-500 active:cursor-grabbing dark:text-zinc-600"
                    >
                      <GripVertical size={14} aria-hidden="true" />
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    {field.custom ? (
                      <Input
                        id={`${id}-${field.fieldId}-name`}
                        size="sm"
                        aria-label={t("nameLabel")}
                        placeholder={t("namePlaceholder")}
                        maxLength={255}
                        value={field.name}
                        onChange={(event) => update(field.fieldId, { name: event.target.value })}
                      />
                    ) : (
                      <span className="text-black dark:text-zinc-50">{field.name}</span>
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    <Checkbox
                      id={`${id}-${field.fieldId}-required`}
                      aria-label={t("requiredLabel", { name: nameOf(field) })}
                      checked={field.required}
                      onChange={(event) => update(field.fieldId, { required: event.target.checked })}
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <Input
                      id={`${id}-${field.fieldId}-wording`}
                      size="sm"
                      aria-label={t("wordingLabel", { name: nameOf(field) })}
                      placeholder={field.name.trim() || t("wordingPlaceholder")}
                      maxLength={255}
                      value={field.wording}
                      onChange={(event) => update(field.fieldId, { wording: event.target.value })}
                    />
                  </td>
                  <td className="py-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      square
                      icon={X}
                      aria-label={t("remove", { name: nameOf(field) })}
                      onClick={() => onChange(fields.filter((item) => item.fieldId !== field.fieldId))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex">
        <Button variant="secondary" size="sm" icon={Plus} className="border-dashed" onClick={addField}>
          {t("add")}
        </Button>
      </div>
    </div>
  )
}
