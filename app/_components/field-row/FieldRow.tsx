import type { ReactNode } from "react"
import { DIVIDER, LABEL_TEXT } from "@/app/_components/issue-detail/styles"

type FieldRowProps = {
  label: ReactNode
  /** The control the label names; without it the label is plain text. */
  htmlFor?: string
  required?: boolean
  /** Lines the label up with the first line, for values that wrap on several lines. */
  alignTop?: boolean
  children: ReactNode
}

/**
 * A label and its value side by side, divided from the next row — e.g. a ticket's details.
 * Lays out on the nearest `@container`: from 760px the label takes a 150px column, below it
 * sits above the value.
 */
export const FieldRow = ({ label, htmlFor, required, alignTop, children }: FieldRowProps) => {
  const LabelTag = htmlFor ? "label" : "span"
  return (
    <div
      className={`grid gap-1.5 border-b py-3 last:border-b-0 @min-[760px]:grid-cols-[150px_minmax(0,1fr)] @min-[760px]:gap-3 ${DIVIDER} ${
        alignTop ? "@min-[760px]:items-start" : "@min-[760px]:items-center"
      }`}
    >
      <LabelTag htmlFor={htmlFor} className={`text-sm ${LABEL_TEXT} ${alignTop ? "@min-[760px]:pt-1.5" : ""}`}>
        {label}
        {required && <span aria-hidden> *</span>}
      </LabelTag>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
