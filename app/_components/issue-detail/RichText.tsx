"use client"

import { Fragment } from "react"
import { Button } from "@/app/_components/button/Button"
import { handlesOf, richTextParts } from "@/app/_lib/issues/mentions"
import type { Issue } from "@/app/_lib/issues/types"

type RichTextProps = {
  text: string
  /** The viewer's name: mentions of them are highlighted. */
  me: string
  issues: Issue[]
  onOpenIssue?: (id: number) => void
}

/** Plain text with `@mentions` highlighted and `#123` turned into links to the issue. */
export const RichText = ({ text, me, issues, onOpenIssue }: RichTextProps) => {
  const mine = handlesOf(me)
  return (
    <>
      {richTextParts(text).map((part, index) => {
        if (part.kind === "text") {
          return <Fragment key={index}>{part.text}</Fragment>
        }
        if (part.kind === "mention") {
          const own = mine.includes(part.handle.toLowerCase())
          return (
            <span
              key={index}
              className={`font-semibold text-blue-700 dark:text-blue-400 ${own ? "rounded bg-blue-50 px-0.5 dark:bg-blue-950/40" : ""}`}
            >
              {part.handle}
            </span>
          )
        }
        const target = issues.find((issue) => issue.id === part.id)
        if (!target || !onOpenIssue) {
          return <Fragment key={index}>{part.text}</Fragment>
        }
        return (
          <Button
            key={index}
            variant="ghost"
            size="sm"
            title={target.title}
            onClick={(event) => {
              event.stopPropagation()
              onOpenIssue(target.id)
            }}
            className={`inline-flex! h-auto! rounded! bg-black/5! px-1! align-baseline font-medium hover:underline dark:bg-white/10! ${
              target.state === "open" ? "" : "line-through opacity-70"
            }`}
          >
            {part.text}
          </Button>
        )
      })}
    </>
  )
}
