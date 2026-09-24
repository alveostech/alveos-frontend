"use client"

import { useId, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { Textarea } from "@/app/_components/input/Textarea"
import { MarkdownPreview } from "./MarkdownPreview"

type MarkdownEditorMode = "write" | "preview"

type MarkdownEditorProps = {
  id: string
  /** Form field name — the textarea stays mounted in preview, so the value
   * is still submitted with the form. */
  name?: string
  label?: ReactNode
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  error?: boolean | ReactNode
  /** Sizing shared by the textarea and the preview, e.g. "min-h-[50dvh]". */
  className?: string
}

export const MarkdownEditor = ({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  required,
  error,
  className,
}: MarkdownEditorProps) => {
  const t = useTranslations("markdownEditor")
  const panelId = useId()
  const [mode, setMode] = useState<MarkdownEditorMode>("write")

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-end justify-between gap-4">
        {label && (
          <label
            htmlFor={id}
            className={`pb-2 text-sm font-medium ${error ? "text-red-600 dark:text-red-400" : "text-black dark:text-zinc-50"}`}
          >
            {label}
            {required && " *"}
          </label>
        )}
        <FilterTabs
          label={t("modeLabel")}
          controls={panelId}
          value={mode}
          onChange={setMode}
          items={[
            { value: "write", label: t("write") },
            { value: "preview", label: t("preview") },
          ]}
          className="ml-auto"
        />
      </div>
      <div id={panelId} role="tabpanel">
        <div hidden={mode !== "write"}>
          <Textarea
            id={id}
            name={name}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            required={required}
            error={error}
            resizable={false}
            caption={t("hint")}
            className={`font-mono leading-6 ${className ?? ""}`}
          />
        </div>
        {mode === "preview" && (
          <MarkdownPreview
            className={`rounded-lg border border-black/8 px-4 py-3 dark:border-white/[.145] ${className ?? ""}`}
          >
            {value}
          </MarkdownPreview>
        )}
      </div>
    </div>
  )
}
