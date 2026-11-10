"use client"

import { useState, type FormEvent } from "react"
import { Play } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { localeNames, locales } from "@/i18n/config"
import type { AiPromptItem, AiPromptPreviewResult, AiPromptPreviewTarget } from "@/app/_lib/staff/ai-prompts"
import { Button } from "@/app/_components/button/Button"
import { CodeBlock } from "@/app/_components/code-block/CodeBlock"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import { ReportCard } from "@/app/_components/report-card/ReportCard"

const FORM_ID = "ai-prompt-preview-form"

type Output = AiPromptPreviewResult["draft"]

type Field = "organizationId" | "userId" | "question" | "departmentId" | "issueId" | "sourceId" | "transcriptionId" | "itemId" | "draftId" | "message" | "typeId"

// what each target asks for, required first; the locale is a select apart
const FIELDS: Record<AiPromptItem["preview"], { required: Field[], optional: Field[], locale?: boolean }> = {
  ASSISTANT_QUESTION: { required: ["organizationId", "userId", "question"], optional: ["departmentId"] },
  ISSUE: { required: ["issueId"], optional: [] },
  ISSUE_SOURCE: { required: ["sourceId"], optional: [] },
  TRANSCRIPTION: { required: ["transcriptionId"], optional: [] },
  KNOWLEDGE_DOCUMENT: { required: ["itemId"], optional: [] },
  CREATION_DRAFT: { required: ["draftId"], optional: ["message"], locale: true },
  ISSUE_DRAFT: { required: ["draftId"], optional: ["typeId"] },
}

const TEXT_FIELDS: Field[] = ["question", "message"]

type AiPromptPreviewPanelProps = {
  prompt: AiPromptItem
  /** The scope's organization: the data must be its own, and Alvy's questions are asked in it. */
  organizationId?: number
  /** The saved draft to try; null while the editor has unsaved changes or nothing new. */
  versionId: number | null
  /** After a preview went through: the version can now be activated. */
  onPreviewed: () => void
}

const OutputView = ({ output }: { output: Output }) => {
  const t = useTranslations("aiPromptPreviewPanel")
  return (
    <div className="flex flex-col gap-3">
      {output.format === "markdown"
        ? <MarkdownPreview emptyMessage={t("emptyAnswer")}>{output.text}</MarkdownPreview>
        : <CodeBlock code={output.text} />}
      {output.toolCalls.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-fg-muted">{t("toolCalls")}</p>
          <ul className="flex flex-col gap-1 text-xs">
            {output.toolCalls.map((call, index) => (
              // a tool can be called twice with the same input: its place is its key
              <li key={index} className="font-mono">
                {call.name}
                {call.input !== null && <span className="text-fg-muted"> {t("notSaved")}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * Tries the saved draft of a prompt on real data the staff picks (by id): the model's answer as the code would
 * get it, nothing saved. Optionally next to what the prompt in use answers on the same data.
 */
export const AiPromptPreviewPanel = ({ prompt, organizationId, versionId, onPreviewed }: AiPromptPreviewPanelProps) => {
  const t = useTranslations("aiPromptPreviewPanel")
  const fields = FIELDS[prompt.preview]
  // a creation summary takes no new message: it's written once the draft is done
  const optional = prompt.promptKey === "CREATION_SUMMARY" ? fields.optional.filter((field) => field !== "message") : fields.optional
  const [values, setValues] = useState<Partial<Record<Field, string>>>(organizationId === undefined ? {} : { organizationId: String(organizationId) })
  const [locale, setLocale] = useState<(typeof locales)[number]>("en")
  const [compare, setCompare] = useState(true)
  const [showErrors, setShowErrors] = useState(false)
  const [running, setRunning] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [result, setResult] = useState<AiPromptPreviewResult | null>(null)

  const valueOf = (field: Field) => values[field]?.trim() ?? ""
  const invalid = (field: Field) => {
    const value = valueOf(field)
    if (value === "") {
      return fields.required.includes(field)
    }
    return !TEXT_FIELDS.includes(field) && !/^\d+$/.test(value)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (versionId === null) {
      return
    }
    if ([...fields.required, ...optional].some(invalid)) {
      setShowErrors(true)
      return
    }
    const target: AiPromptPreviewTarget = fields.locale ? { locale } : {}
    for (const field of [...fields.required, ...optional]) {
      const value = valueOf(field)
      if (value !== "") {
        Object.assign(target, { [field]: TEXT_FIELDS.includes(field) ? value : Number(value) })
      }
    }
    setRunning(true)
    setFailure(null)
    void client.staff.previewAiPrompt({ versionId, target, compare })
      .then(({ status, data }) => {
        if (status !== 200) {
          // the API says why: missing data, another organization's, the model not answering
          setFailure((data as unknown as { message?: string }).message ?? t("failed"))
          return
        }
        setResult(data)
        onPreviewed()
      })
      .catch(() => setFailure(t("failed")))
      .finally(() => setRunning(false))
  }

  return (
    <ReportCard surface="dashboard" title={t("title")} description={t(`targets.${prompt.preview}`)}>
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {[...fields.required, ...optional].filter((field) => !TEXT_FIELDS.includes(field)).map((field) => (
            <Input
              key={field}
              id={`ai-prompt-preview-${field}`}
              inputMode="numeric"
              label={t(`fields.${field}`)}
              required={fields.required.includes(field)}
              // the scope's organization: the data must be in it
              disabled={field === "organizationId" && organizationId !== undefined}
              value={values[field] ?? ""}
              onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))}
              error={showErrors && invalid(field) && t("invalidId")}
            />
          ))}
          {fields.locale && (
            <Select
              id="ai-prompt-preview-locale"
              label={t("fields.locale")}
              value={locale}
              onChange={(value) => setLocale(value as (typeof locales)[number])}
              options={locales.map((value) => ({ value, label: localeNames[value] }))}
            />
          )}
        </div>
        {[...fields.required, ...optional].filter((field) => TEXT_FIELDS.includes(field)).map((field) => (
          <Textarea
            key={field}
            id={`ai-prompt-preview-${field}`}
            label={t(`fields.${field}`)}
            required={fields.required.includes(field)}
            rows={3}
            maxLength={4000}
            value={values[field] ?? ""}
            onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))}
            error={showErrors && invalid(field) && t("required")}
          />
        ))}
        <div className="flex flex-wrap items-center gap-4">
          <Checkbox id="ai-prompt-preview-compare" label={t("compare")} checked={compare} onChange={(event) => setCompare(event.target.checked)} />
          <Button type="submit" form={FORM_ID} icon={Play} loading={running} disabled={versionId === null} className="ml-auto">
            {t("run")}
          </Button>
        </div>
        {versionId === null && <p className="text-sm text-fg-muted">{t("saveFirst")}</p>}
        {failure && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{failure}</p>}
      </form>

      {result && (
        <div className={`mt-6 grid gap-5 ${result.current ? "lg:grid-cols-2" : ""}`}>
          <section className="flex min-w-0 flex-col gap-2">
            <h3 className="text-sm font-medium text-fg">{t("draftOutput")}</h3>
            <OutputView output={result.draft} />
          </section>
          {result.current && (
            <section className="flex min-w-0 flex-col gap-2">
              <h3 className="text-sm font-medium text-fg">{t("currentOutput")}</h3>
              <OutputView output={result.current} />
            </section>
          )}
        </div>
      )}
    </ReportCard>
  )
}
