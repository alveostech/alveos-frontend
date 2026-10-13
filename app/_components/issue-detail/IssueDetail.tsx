"use client"

import { useState } from "react"
import { CircleCheck, CircleDot, CircleSlash, Eye, Trash2, X } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"
import { IssueStateIcon } from "@/app/_components/issue-card/IssueFields"
import { StarButton } from "@/app/_components/issue-card/StarButton"
import { MarkdownEditor } from "@/app/_components/markdown-editor/MarkdownEditor"
import { Select } from "@/app/_components/input/Select"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import { ApprovalsSection } from "@/app/_components/ticket-workflow/ApprovalsSection"
import { SlaPanel } from "@/app/_components/ticket-workflow/SlaPanel"
import { StageProgress } from "@/app/_components/ticket-workflow/StageProgress"
import { TicketActions } from "@/app/_components/ticket-workflow/TicketActions"
import { StageBadge, TicketTypeLabel } from "@/app/_components/ticket-workflow/TicketBadges"
import { TicketFields } from "@/app/_components/ticket-workflow/TicketFields"
import { hasPendingApproval, issuesStore } from "@/app/_lib/issues/issues-store"
import { citingIssues, handlesOf } from "@/app/_lib/issues/mentions"
import type { Issue, IssueMeta, IssueState } from "@/app/_lib/issues/types"
import { IssueSidebar } from "./IssueSidebar"
import { IssueTimeline } from "./IssueTimeline"
import { useIssueTemplates } from "./use-issue-templates"

export const issueCommentFieldId = (id: number) => `issue-${id}-comment`

type IssueDetailProps = {
  issue: Issue
  /** Every issue, to resolve `#123` references. */
  issues: Issue[]
  meta: IssueMeta
  me: string
  now: number
  starred: boolean
  onToggleStar: () => void
  viewers?: string[]
  onOpenIssue: (id: number) => void
  /** Called after the issue was deleted, with a copy of it for undo. */
  onDeleted: (snapshot: Issue) => void
  /** Shown in the header when the detail is not inside a dialog that has its own. */
  onClose?: () => void
}

const STATE_PILL_CLASSES: Record<IssueState, string> = {
  open: "bg-emerald-600 text-white dark:bg-emerald-500",
  closed: "bg-violet-600 text-white dark:bg-violet-500",
  not_planned: "bg-zinc-500 text-white",
}

/**
 * Everything about one issue: title, state, where it is in the help-desk
 * flow (stage, approvals, SLA), description, checklist, timeline, comments
 * and its properties. Mount it with `key={issue.id}` so drafts
 * never leak from one issue to another.
 */
export const IssueDetail = ({
  issue,
  issues,
  meta,
  me,
  now,
  starred,
  onToggleStar,
  viewers = [],
  onOpenIssue,
  onDeleted,
  onClose,
}: IssueDetailProps) => {
  const t = useTranslations("issueDetail")
  const tState = useTranslations("issueFields.state")
  const format = useFormatter()
  const templates = useIssueTemplates()
  const [title, setTitle] = useState(issue.title)
  const [shownTitle, setShownTitle] = useState(issue.title)
  const [editingBody, setEditingBody] = useState(false)
  const [bodyDraft, setBodyDraft] = useState("")
  const [newTask, setNewTask] = useState("")
  const [comment, setComment] = useState("")
  const [commentKind, setCommentKind] = useState<"internal" | "public">("internal")
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Follow renames made elsewhere (undo) unless the title is being edited.
  if (issue.title !== shownTitle) {
    setShownTitle(issue.title)
    setTitle(issue.title)
  }

  const update = issuesStore.update

  const commitTitle = () => {
    const next = title.trim()
    if (!next) {
      setTitle(issue.title)
    } else if (next !== issue.title) {
      update(issue.id, { title: next }, me, { type: "renamed", title: next })
    }
  }

  const setState = (state: IssueState) => issuesStore.setState(issue.id, state, me)

  const saveBody = () => {
    setEditingBody(false)
    if (bodyDraft !== issue.body) {
      update(issue.id, { body: bodyDraft }, me, { type: "description" })
    }
  }

  const applyTemplate = (id: (typeof templates)[number]["id"]) => {
    const template = templates.find((item) => item.id === id)
    if (!template) {
      return
    }
    update(issue.id, { body: template.body }, me, { type: "template", template: id })
    if (template.tasks.length > 0 && issue.tasks.length === 0) {
      issuesStore.addTasks(issue.id, template.tasks, me)
    }
    setBodyDraft(template.body)
    setEditingBody(true)
  }

  const addTask = () => {
    const text = newTask.trim()
    if (text) {
      issuesStore.addTasks(issue.id, [text], me)
      setNewTask("")
    }
  }

  const sendComment = () => {
    const text = comment.trim()
    if (text) {
      issuesStore.comment(issue.id, me, text, commentKind === "internal")
      setComment("")
    }
  }

  const insertMention = (handle: string) => {
    const field = document.getElementById(issueCommentFieldId(issue.id)) as HTMLTextAreaElement | null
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

  const doneTasks = issue.tasks.filter((task) => task.done).length
  const cited = citingIssues(issue, issues)
  const mentionable = meta.team.filter((name) => name !== me)
  const approvalPending = hasPendingApproval(issue)

  return (
    <div className="@container flex flex-col gap-5">
      {/* header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-2">
          <span className="pt-2 font-mono text-sm text-zinc-400">#{issue.id}</span>
          <div className="min-w-0 flex-1">
            <Input
              id={`issue-${issue.id}-title`}
              aria-label={t("titleLabel")}
              value={title}
              maxLength={200}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={commitTitle}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur()
                }
                if (event.key === "Escape") {
                  event.stopPropagation()
                  setTitle(issue.title)
                  requestAnimationFrame(() => (event.target as HTMLInputElement).blur())
                }
              }}
              className="h-auto! border-transparent! bg-transparent! px-1.5! py-1 text-lg! font-semibold hover:border-black/8! focus:border-black! dark:hover:border-white/[.145]! dark:focus:border-zinc-50!"
            />
          </div>
          {viewers.length > 0 && (
            <span className="flex items-center gap-1.5 pt-2 text-sky-500" title={t("viewing", { names: viewers.join(", ") })}>
              <Eye size={15} aria-hidden="true" />
              <span className="sr-only">{t("viewing", { names: viewers.join(", ") })}</span>
              <AvatarStack names={viewers} />
            </span>
          )}
          <span className="pt-0.5">
            <StarButton starred={starred} onToggle={onToggleStar} size="md" />
          </span>
          {onClose && (
            <Button variant="ghost" size="sm" square icon={X} aria-label={t("close")} title={t("close")} onClick={onClose} />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold [&_svg]:text-current! ${STATE_PILL_CLASSES[issue.state]}`}>
            <IssueStateIcon state={issue.state} />
            {tState(issue.state)}
          </span>
          {issue.state === "open" ? (
            <>
              <Button size="sm" variant="secondary" icon={CircleCheck} disabled={approvalPending} onClick={() => setState("closed")}>
                {t("closeCompleted")}
              </Button>
              <Button size="sm" variant="secondary" icon={CircleSlash} disabled={approvalPending} onClick={() => setState("not_planned")}>
                {t("closeNotPlanned")}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="secondary" icon={CircleDot} onClick={() => setState("open")}>
              {t("reopen")}
            </Button>
          )}
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {t("openedUpdated", {
              opened: format.relativeTime(issue.createdAt, now),
              updated: format.relativeTime(issue.updatedAt, now),
            })}
          </span>
        </div>
        {approvalPending && <p className="text-xs text-zinc-600 dark:text-zinc-400">{t("closeBlocked")}</p>}
      </div>

      <section aria-labelledby={`issue-${issue.id}-flow`} className="flex flex-col gap-3 rounded-lg border border-black/8 px-3 py-3 dark:border-white/[.145]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 id={`issue-${issue.id}-flow`} className="text-sm font-semibold">
            {t("flow")}
          </h3>
          <StageBadge stage={issue.ticket.stage} />
          <TicketTypeLabel type={issue.ticket.type} />
        </div>
        <StageProgress issue={issue} now={now} />
        <TicketActions issue={issue} me={me} now={now} onOpenIssue={onOpenIssue} />
      </section>

      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_260px]">
        {/* main column */}
        <div className="flex min-w-0 flex-col gap-5">
          <ApprovalsSection issue={issue} me={me} now={now} />
          <SlaPanel issue={issue} now={now} />

          <section aria-labelledby={`issue-${issue.id}-description`} className="rounded-lg border border-black/8 dark:border-white/[.145]">
            <div className="flex items-center gap-2 border-b border-black/8 px-3 py-1.5 dark:border-white/[.145]">
              <h3 id={`issue-${issue.id}-description`} className="text-sm font-semibold">
                {t("description")}
              </h3>
              {!editingBody && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto h-7!"
                  onClick={() => {
                    setBodyDraft(issue.body)
                    setEditingBody(true)
                  }}
                >
                  {t("edit")}
                </Button>
              )}
            </div>
            {editingBody ? (
              <div className="flex flex-col gap-2 p-3">
                <MarkdownEditor
                  id={`issue-${issue.id}-body`}
                  value={bodyDraft}
                  onChange={setBodyDraft}
                  placeholder={t("descriptionPlaceholder")}
                  className="min-h-40"
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditingBody(false)}>
                    {t("cancel")}
                  </Button>
                  <Button size="sm" onClick={saveBody}>
                    {t("saveDescription")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="px-3 py-3">
                <MarkdownPreview emptyMessage={t("noDescription")}>{issue.body}</MarkdownPreview>
                {!issue.body.trim() && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {t("startFromTemplate")}
                    {templates.map((template) => (
                      <Button key={template.id} size="sm" variant="secondary" className="h-7!" onClick={() => applyTemplate(template.id)}>
                        {template.name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section aria-labelledby={`issue-${issue.id}-checklist`} className="flex flex-col gap-2 rounded-lg border border-black/8 px-3 py-2.5 dark:border-white/[.145]">
            <div className="flex items-center gap-3">
              <h3 id={`issue-${issue.id}-checklist`} className="text-sm font-semibold">
                {t("checklist")}
              </h3>
              {issue.tasks.length > 0 && (
                <>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {t("checklistProgress", { done: doneTasks, total: issue.tasks.length })}
                  </span>
                  <span
                    role="progressbar"
                    aria-label={t("checklist")}
                    aria-valuemin={0}
                    aria-valuemax={issue.tasks.length}
                    aria-valuenow={doneTasks}
                    className="h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-black/8 dark:bg-white/10"
                  >
                    <span
                      className="block h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                      style={{ width: `${Math.round((doneTasks / issue.tasks.length) * 100)}%` }}
                    />
                  </span>
                </>
              )}
            </div>
            {issue.tasks.map((task) => (
              <div key={task.id} className="group/task flex items-center gap-2">
                <div className={`min-w-0 flex-1 text-sm ${task.done ? "text-zinc-400 line-through" : ""}`}>
                  <Checkbox
                    id={`task-${task.id}`}
                    checked={task.done}
                    label={task.text}
                    onChange={(event) => {
                      const done = event.target.checked
                      issuesStore.setTasks(
                        issue.id,
                        issue.tasks.map((item) => (item.id === task.id ? { ...item, done } : item)),
                        me,
                        done ? { type: "taskDone", text: task.text } : undefined,
                      )
                    }}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  square
                  icon={Trash2}
                  aria-label={t("removeTask", { text: task.text })}
                  title={t("removeTask", { text: task.text })}
                  className="size-7! opacity-0 group-hover/task:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                  onClick={() => issuesStore.setTasks(issue.id, issue.tasks.filter((item) => item.id !== task.id), me)}
                />
              </div>
            ))}
            <Input
              id={`issue-${issue.id}-new-task`}
              size="sm"
              maxLength={140}
              autoComplete="off"
              aria-label={t("addTask")}
              placeholder={t("addTaskPlaceholder")}
              value={newTask}
              onChange={(event) => setNewTask(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  addTask()
                }
              }}
            />
          </section>

          {cited.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
              <span className="font-semibold">{t("citedIn")}</span>
              {cited.map((other) => (
                <Button key={other.id} size="sm" variant="secondary" className="h-6! max-w-full px-2! text-xs!" onClick={() => onOpenIssue(other.id)}>
                  <span className="truncate">
                    #{other.id} {other.title}
                  </span>
                </Button>
              ))}
            </div>
          )}

          <IssueTimeline issue={issue} issues={issues} me={me} now={now} onOpenIssue={onOpenIssue} />

          <div className="flex flex-col gap-2">
            <Textarea
              id={issueCommentFieldId(issue.id)}
              label={<span className="sr-only">{t("comment")}</span>}
              rows={3}
              placeholder={t("commentPlaceholder")}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault()
                  sendComment()
                }
              }}
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {mentionable.length > 0 && <span className="text-xs text-zinc-500">{t("mention")}</span>}
              {mentionable.map((name) => {
                const handle = handlesOf(name)[0]
                return (
                  <Button key={name} size="sm" variant="secondary" className="h-6! px-2! text-xs!" onClick={() => insertMention(handle)}>
                    {handle}
                  </Button>
                )
              })}
              <div className="ml-auto flex items-end gap-2">
                <div className="w-48">
                  <Select
                    id={`issue-${issue.id}-comment-kind`}
                    size="sm"
                    label={<span className="sr-only">{t("commentKind.label")}</span>}
                    value={commentKind}
                    onChange={(value) => setCommentKind(value as "internal" | "public")}
                    options={[
                      { value: "internal", label: t("commentKind.internal") },
                      { value: "public", label: t("commentKind.public") },
                    ]}
                  />
                </div>
                <Button size="sm" disabled={!comment.trim()} onClick={sendComment}>
                  {t("send")}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* properties */}
        <aside aria-label={t("properties")} className="@3xl:border-l @3xl:border-black/8 @3xl:pl-5 @3xl:dark:border-white/[.145]">
          <div className="flex flex-col gap-6">
            <TicketFields issue={issue} me={me} now={now} onOpenIssue={onOpenIssue} />
            <IssueSidebar issue={issue} meta={meta} me={me} now={now} onDelete={() => setConfirmingDelete(true)} />
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() => {
          const [snapshot] = issuesStore.snapshot([issue.id])
          setConfirmingDelete(false)
          issuesStore.remove([issue.id])
          if (snapshot) {
            onDeleted(snapshot)
          }
        }}
        title={t("deleteTitle", { id: issue.id })}
        confirmLabel={t("deleteConfirm")}
        confirmIcon={Trash2}
        variant="danger"
      >
        <p>{t("deleteBody")}</p>
      </ConfirmModal>
    </div>
  )
}
