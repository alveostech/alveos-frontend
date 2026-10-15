"use client"

import { useRef, type ReactNode } from "react"
import { AtSign, Link, List } from "lucide-react"
import { useTranslations } from "next-intl"

type RichTextInputProps = {
  id: string
  /** Markdown. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  required?: boolean
  invalid?: boolean
  /** Id of the error message under the field. */
  describedBy?: string
}

type Edit = { text: string, select: [number, number] }

const TOOL_CLASSES =
  "inline-flex h-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-black/5 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"

type ToolProps = { label: string, onClick: () => void, wide?: boolean, children: ReactNode }

const Tool = ({ label, onClick, wide = false, children }: ToolProps) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className={`${TOOL_CLASSES} ${wide ? "gap-1 px-2 text-xs" : "w-7"}`}>
    {children}
  </button>
)

/**
 * A Markdown textarea with a formatting toolbar: bold, italic, list, link and mention
 * insert their Markdown around the selection.
 */
export const RichTextInput = ({ id, value, onChange, placeholder, rows = 5, required, invalid, describedBy }: RichTextInputProps) => {
  const t = useTranslations("richTextInput")
  const ref = useRef<HTMLTextAreaElement>(null)

  // Replaces the selection with `edit`'s text, then selects `select` inside it.
  const apply = (edit: (selected: string, start: number) => Edit) => {
    const field = ref.current
    if (!field) {
      return
    }
    const { selectionStart: start, selectionEnd: end } = field
    const result = edit(value.slice(start, end), start)
    onChange(value.slice(0, start) + result.text + value.slice(end))
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(start + result.select[0], start + result.select[1])
    })
  }

  const wrap = (marker: string) =>
    apply((selected) => ({ text: `${marker}${selected}${marker}`, select: [marker.length, marker.length + selected.length] }))

  const bulletList = () =>
    apply((selected, start) => {
      const newline = start > 0 && value[start - 1] !== "\n" ? "\n" : ""
      const text = `${newline}${selected.split("\n").map((line) => `- ${line}`).join("\n")}`
      return { text, select: [text.length, text.length] }
    })

  const link = () =>
    apply((selected) => {
      const text = `[${selected}](url)`
      // With a selection, select "url" to type over it; without, put the cursor on the label.
      return { text, select: selected ? [selected.length + 3, selected.length + 6] : [1, 1] }
    })

  const mention = () => apply((selected) => ({ text: `@${selected}`, select: [selected.length + 1, selected.length + 1] }))

  return (
    <div
      className={`overflow-hidden rounded-lg border transition-colors duration-150 ${
        invalid
          ? "border-red-400 dark:border-red-800"
          : "border-black/8 hover:border-black/20 focus-within:border-black! dark:border-white/[.145] dark:hover:border-white/30 dark:focus-within:border-zinc-50!"
      } bg-white dark:bg-black`}
    >
      <div
        role="toolbar"
        aria-label={t("toolbar")}
        aria-controls={id}
        className="flex items-center gap-0.5 border-b border-black/8 bg-zinc-50 px-1.5 py-1 dark:border-white/[.145] dark:bg-white/5"
      >
        <Tool label={t("bold")} onClick={() => wrap("**")}>
          <span aria-hidden className="text-sm font-bold">B</span>
        </Tool>
        <Tool label={t("italic")} onClick={() => wrap("_")}>
          <span aria-hidden className="font-serif text-sm italic">I</span>
        </Tool>
        <Tool label={t("bulletList")} onClick={bulletList}>
          <List aria-hidden className="size-4" strokeWidth={2} />
        </Tool>
        <Tool label={t("link")} onClick={link}>
          <Link aria-hidden className="size-4" strokeWidth={2} />
        </Tool>
        <span aria-hidden className="mx-1.5 h-4 w-px shrink-0 bg-black/10 dark:bg-white/15" />
        <Tool label={t("mention")} onClick={mention} wide>
          <AtSign aria-hidden className="size-3.5" strokeWidth={2} />
          <span aria-hidden>{t("mention")}</span>
        </Tool>
      </div>
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        required={required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="block w-full resize-y bg-transparent px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
      />
    </div>
  )
}
