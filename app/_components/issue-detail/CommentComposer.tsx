"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Textarea } from "@/app/_components/input/Textarea"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import { handlesOf } from "@/app/_lib/issues/mentions"
import type { Issue } from "@/app/_lib/issues/types"
import { BOX, DIVIDER, OUTLINE_BUTTON } from "./styles"

type CommentKind = "internal" | "public"

export const issueCommentFieldId = (id: number) => `issue-${id}-comment`

/** Writes a comment: quick mentions below, and whether only the team or also the requester sees it. */
export const CommentComposer = ({ issue, me, team }: { issue: Issue, me: string, team: string[] }) => {
  const t = useTranslations("issueDetail")
  const [comment, setComment] = useState("")
  const [kind, setKind] = useState<CommentKind>("internal")
  const fieldId = issueCommentFieldId(issue.id)
  const mentionable = team.filter((name) => name !== me)

  const send = () => {
    const text = comment.trim()
    if (text) {
      issuesStore.comment(issue.id, me, text, kind === "internal")
      setComment("")
    }
  }

  const insertMention = (handle: string) => {
    const field = document.getElementById(fieldId) as HTMLTextAreaElement | null
    const position = field?.selectionStart ?? comment.length
    const before = comment.slice(0, position)
    const after = comment.slice(position)
    const inserted = `${before && !/\s$/.test(before) ? " " : ""}${handle} `
    setComment(before + inserted + after)
    requestAnimationFrame(() => {
      field?.focus()
      const caret = (before + inserted).length
      field?.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="flex gap-3">
      <Avatar name={me} size="md" ring="none" />
      <div className={`${BOX} min-w-0 flex-1`}>
        <Textarea
          id={fieldId}
          variant="inline"
          label={<span className="sr-only">{t("comment")}</span>}
          rows={3}
          resizable={false}
          placeholder={t("commentPlaceholder")}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              send()
            }
          }}
          className="field-sizing-content min-h-20 rounded-b-none border-0! px-4! py-3! hover:bg-transparent! focus:bg-transparent! dark:hover:bg-transparent! dark:focus:bg-transparent!"
        />
        <div className={`flex flex-wrap items-center gap-2 border-t px-3 py-2 ${DIVIDER}`}>
          {mentionable.length > 0 && (
            <div role="group" aria-label={t("mention")} className="flex flex-wrap gap-1.5">
              {mentionable.map((name) => {
                const handle = handlesOf(name)[0]
                return (
                  <Button
                    key={name}
                    size="sm"
                    variant="secondary"
                    className={`h-6! rounded-full! px-2! text-xs! font-normal! ${OUTLINE_BUTTON}`}
                    onClick={() => insertMention(handle)}
                  >
                    {handle}
                  </Button>
                )
              })}
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            <SegmentedControl
              name={`issue-${issue.id}-comment-kind`}
              label={t("commentKind.label")}
              value={kind}
              onChange={setKind}
              items={[
                { value: "internal", label: t("commentKind.internal") },
                { value: "public", label: t("commentKind.public") },
              ]}
            />
            <Button size="sm" disabled={!comment.trim()} onClick={send}>
              {t("send")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
