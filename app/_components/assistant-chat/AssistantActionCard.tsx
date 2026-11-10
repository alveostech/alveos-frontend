"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { BookOpen, Check, CircleAlert, FilePlus, FileText, PencilLine, Plus, X, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import type { AssistantIssueEdits } from "@/app/_lib/assistant/assistant-actions"
import type { AssistantAction } from "@/app/_lib/assistant/ask-assistant-stream"
import { EditIssueProposalButton } from "./EditIssueProposalButton"
import { lineDiff } from "@/app/_lib/assistant/line-diff"
import { knowledgeItemHref } from "@/app/_lib/knowledge/spaces"

type ActionType = AssistantAction["type"]

const TYPE_ICONS: Record<ActionType, LucideIcon> = {
  CREATE_ISSUE: Plus,
  UPDATE_ISSUE: PencilLine,
  CREATE_ARTICLE_DRAFT: FilePlus,
  UPDATE_ARTICLE: BookOpen,
  SAVE_FILE_TO_KNOWLEDGE: FileText,
}

/** A label and its value, on one line. */
const Detail = ({ label, children }: { label: string, children: ReactNode }) => (
  <div className="flex min-w-0 gap-2 text-[12.5px]">
    <dt className="shrink-0 text-fg-subtle">{label}</dt>
    <dd className="min-w-0 truncate text-fg-soft">{children}</dd>
  </div>
)

/** How an article's Markdown changes, line by line. */
const ArticleDiff = ({ before, after }: { before: string, after: string }) => (
  <pre className="max-h-72 overflow-auto rounded-lg bg-fg/5 dark:bg-black/40 p-2.5 text-[12px] leading-relaxed whitespace-pre-wrap">
    {lineDiff(before, after).map((line, index) => (
      <div
        key={index}
        className={line.kind === "added" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : line.kind === "removed" ? "bg-red-500/10 text-red-700 dark:text-red-300 line-through" : "text-fg-muted"}
      >
        <span aria-hidden className="mr-2 select-none">{line.kind === "added" ? "+" : line.kind === "removed" ? "-" : " "}</span>
        {line.text || " "}
      </div>
    ))}
  </pre>
)

/** What the action would do, from its preview, as its type shows it. */
const ActionPreview = ({ action }: { action: AssistantAction }) => {
  const t = useTranslations("assistantChat.actions")
  const tPriority = useTranslations("issuePriority.values")
  const { preview } = action
  const priority = preview.priority as "URGENT" | "HIGH" | "MEDIUM" | "LOW" | undefined

  switch (action.type) {
    case "CREATE_ISSUE":
      return (
        <>
          <p className="text-[14px] font-medium text-fg">{preview.title}</p>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
            <Detail label={t("fields.department")}>{preview.department}</Detail>
            {preview.project && <Detail label={t("fields.project")}>{preview.project}</Detail>}
            <Detail label={t("fields.type")}>{preview.issueType}</Detail>
            {priority && <Detail label={t("fields.priority")}>{tPriority(priority)}</Detail>}
            <Detail label={t("fields.assignee")}>{preview.assignee ?? t("unassigned")}</Detail>
            {preview.due && <Detail label={t("fields.due")}>{preview.due}</Detail>}
            {preview.labels && preview.labels.length > 0 && <Detail label={t("fields.labels")}>{preview.labels.join(", ")}</Detail>}
          </dl>
          {preview.description && (
            <MarkdownPreview className="dark:prose-invert max-h-40 overflow-auto text-[12.5px]">{preview.description}</MarkdownPreview>
          )}
        </>
      )
    case "UPDATE_ISSUE":
      return (
        <>
          <p className="text-[14px] font-medium text-fg">{preview.key} · {preview.title}</p>
          <dl className="flex flex-col gap-1">
            {preview.changes?.map((change) => (
              <Detail key={change.field} label={t(`fields.${change.field}`)}>
                {(change.field === "priority" && change.from ? tPriority(change.from as NonNullable<typeof priority>) : change.from) ?? t("none")}
                {" → "}
                {(change.field === "priority" && change.to ? tPriority(change.to as NonNullable<typeof priority>) : change.to) ?? t("none")}
              </Detail>
            ))}
          </dl>
        </>
      )
    case "CREATE_ARTICLE_DRAFT":
      return (
        <>
          <p className="text-[14px] font-medium text-fg">{preview.title}</p>
          <dl><Detail label={t("fields.space")}>{preview.space}</Detail></dl>
          <details className="text-[12.5px] text-fg-muted">
            <summary className="cursor-pointer">{t("showContent")}</summary>
            <MarkdownPreview className="dark:prose-invert mt-2 max-h-72 overflow-auto text-[12.5px]">{preview.content ?? ""}</MarkdownPreview>
          </details>
        </>
      )
    case "UPDATE_ARTICLE":
      return (
        <>
          <p className="text-[14px] font-medium text-fg">{preview.title}</p>
          <dl className="flex flex-col gap-1">
            <Detail label={t("fields.space")}>{preview.space}</Detail>
            {preview.before && preview.before.title !== preview.title && (
              <Detail label={t("fields.title")}>{preview.before.title} → {preview.title}</Detail>
            )}
          </dl>
          <p className="text-[12px] text-fg-subtle">{t("whatChanges")}</p>
          <ArticleDiff before={preview.before?.content ?? ""} after={preview.content ?? ""} />
        </>
      )
    case "SAVE_FILE_TO_KNOWLEDGE":
      return (
        <>
          <p className="text-[14px] font-medium text-fg">{preview.title}</p>
          <dl className="flex flex-col gap-1">
            <Detail label={t("fields.file")}>{preview.fileName}</Detail>
            <Detail label={t("fields.space")}>{preview.space}</Detail>
          </dl>
        </>
      )
  }
}

/** Where to see what a done action made or changed. */
const outcomeLink = (action: AssistantAction) => {
  const { outcome } = action
  if (!outcome) {
    return null
  }
  if (outcome.kind === "issue") {
    return { href: `/dashboard/issues/${outcome.issueId}`, key: outcome.key }
  }
  return {
    href: knowledgeItemHref({
      id: outcome.itemId,
      type: action.type === "SAVE_FILE_TO_KNOWLEDGE" ? "DOCUMENT" : "ARTICLE",
      departmentId: outcome.departmentId,
      projectId: outcome.projectId,
      folderId: outcome.folderId,
      url: null,
    }),
    key: null,
  }
}

type AssistantActionCardProps = {
  action: AssistantAction
  /** With `issue`, a create-issue proposal as the person edited it. `false` when the API refused or couldn't be reached. */
  onConfirm: (actionId: number, issue?: AssistantIssueEdits) => Promise<boolean>
  onDismiss: (actionId: number) => Promise<boolean>
}

/** Something Alvy proposed to do: what it would do, and Confirm / Dismiss until it's settled, then what came of it. Dark-only. */
export const AssistantActionCard = ({ action, onConfirm, onDismiss }: AssistantActionCardProps) => {
  const t = useTranslations("assistantChat.actions")
  const [busy, setBusy] = useState<"confirm" | "dismiss" | null>(null)
  const [requestFailed, setRequestFailed] = useState(false)
  const Icon = TYPE_ICONS[action.type]
  const link = outcomeLink(action)

  const settle = async(how: "confirm" | "dismiss") => {
    setBusy(how)
    setRequestFailed(false)
    const settled = await (how === "confirm" ? onConfirm : onDismiss)(action.id)
    setBusy(null)
    setRequestFailed(!settled)
  }

  return (
    <article
      aria-label={t(`types.${action.type}`)}
      className={`flex flex-col gap-2.5 rounded-xl border p-3 ${
        action.status === "PROPOSED" ? "border-accent-line/40 dark:border-[#E3B400]/40 bg-[#E3B400]/5" : "border-fg/8 bg-surface-2 dark:bg-[#1f1f22]"
      } ${action.status === "DISMISSED" ? "opacity-60" : ""}`}
    >
      <header className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-fg-muted uppercase">
        <Icon aria-hidden className="size-4 shrink-0 text-accent-fg dark:text-[#E3B400]" />
        {t(`types.${action.type}`)}
      </header>

      <ActionPreview action={action} />

      {action.status === "PROPOSED" && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="accent" size="sm" icon={Check} loading={busy === "confirm"} disabled={busy !== null} onClick={() => void settle("confirm")}>
            {t("confirm")}
          </Button>
          <Button variant="ghost" size="sm" icon={X} loading={busy === "dismiss"} disabled={busy !== null} onClick={() => void settle("dismiss")}>
            {t("dismiss")}
          </Button>
          {action.type === "CREATE_ISSUE" && (
            <EditIssueProposalButton action={action} disabled={busy !== null} onConfirm={(issue) => onConfirm(action.id, issue)} />
          )}
          {requestFailed && <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-300">{t("requestFailed")}</p>}
        </div>
      )}
      {action.status === "DONE" && (
        <p role="status" className="flex items-center gap-2 text-[12.5px] text-emerald-700 dark:text-emerald-300">
          <Check aria-hidden className="size-4" />
          {t("done")}
          {link && (
            <Link href={link.href} className="font-medium text-accent-fg dark:text-[#E3B400] hover:underline">
              {link.key ? t("openIssue", { key: link.key }) : t("openItem")}
            </Link>
          )}
        </p>
      )}
      {action.status === "FAILED" && (
        <p role="alert" className="flex items-start gap-2 text-[12.5px] text-red-700 dark:text-red-300">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            {t("failed")}
            {action.error && <span className="block text-fg-muted">{action.error}</span>}
          </span>
        </p>
      )}
      {action.status === "DISMISSED" && <p className="text-[12.5px] text-fg-muted">{t("dismissed")}</p>}
    </article>
  )
}
