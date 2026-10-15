"use client"

import { useState } from "react"
import { Eye, Trash2 } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"
import { StarButton } from "@/app/_components/issue-card/StarButton"
import { ApprovalsSection } from "@/app/_components/ticket-workflow/ApprovalsSection"
import { SlaPanel } from "@/app/_components/ticket-workflow/SlaPanel"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import type { Issue, IssueMeta } from "@/app/_lib/issues/types"
import { CommentComposer } from "./CommentComposer"
import { DetailsPanel } from "./DetailsPanel"
import { FlowPanel } from "./FlowPanel"
import { IssueActivity } from "./IssueActivity"
import { SystemInfo } from "./SystemInfo"
import { BOX, BODY_TEXT, DIVIDER, LABEL_TEXT, MUTED_TEXT, OUTLINE_BUTTON, SECTION_TITLE, TITLE_TEXT } from "./styles"
import { useIssueTemplates } from "./use-issue-templates"

export { issueCommentFieldId } from "./CommentComposer"

type IssueDetailProps = {
  issue: Issue
  /** Every issue, to resolve `#123` references. */
  issues: Issue[]
  meta: IssueMeta
  me: string
  now: number
  starred: boolean
  onToggleStar: () => void
  /** Who else has the issue open right now. */
  viewers?: string[]
  onOpenIssue: (id: number) => void
}

/**
 * Everything about one ticket: where it is in its flow, title, description,
 * approvals, checklist and activity on the left; its properties, SLA and
 * system facts on the right. Below 860px of available width — the drawer on a
 * small laptop, the split pane — the two columns stack. Mount it with `key={issue.id}` so drafts never leak between issues.
 */
export const IssueDetail = ({ issue, issues, meta, me, now, starred, onToggleStar, viewers = [], onOpenIssue }: IssueDetailProps) => {
  const t = useTranslations("issueDetail")
  const format = useFormatter()
  const templates = useIssueTemplates()
  const [title, setTitle] = useState(issue.title)
  const [shownTitle, setShownTitle] = useState(issue.title)
  const [body, setBody] = useState(issue.body)
  const [shownBody, setShownBody] = useState(issue.body)
  const [newTask, setNewTask] = useState("")

  // Follow changes made elsewhere (undo, a template) unless they are being edited.
  if (issue.title !== shownTitle) {
    setShownTitle(issue.title)
    setTitle(issue.title)
  }
  if (issue.body !== shownBody) {
    setShownBody(issue.body)
    setBody(issue.body)
  }

  const update = issuesStore.update
  const id = (name: string) => `issue-${issue.id}-${name}`

  const commitTitle = () => {
    const next = title.trim()
    if (!next) {
      setTitle(issue.title)
    } else if (next !== issue.title) {
      update(issue.id, { title: next }, me, { type: "renamed", title: next })
    }
  }

  const commitBody = () => {
    if (body !== issue.body) {
      update(issue.id, { body }, me, { type: "description" })
    }
  }

  const applyTemplate = (templateId: (typeof templates)[number]["id"]) => {
    const template = templates.find((item) => item.id === templateId)
    if (!template) {
      return
    }
    update(issue.id, { body: template.body }, me, { type: "template", template: templateId })
    if (template.tasks.length > 0 && issue.tasks.length === 0) {
      issuesStore.addTasks(issue.id, template.tasks, me)
    }
  }

  const addTask = () => {
    const text = newTask.trim()
    if (text) {
      issuesStore.addTasks(issue.id, [text], me)
      setNewTask("")
    }
  }

  const doneTasks = issue.tasks.filter((task) => task.done).length
  const others = viewers.filter((name) => name !== me)

  return (
    <div className="@container flex flex-col gap-6">
      <FlowPanel issue={issue} me={me} now={now} onOpenIssue={onOpenIssue} />

      {/* title */}
      <div className="flex flex-col gap-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <Input
              id={id("title")}
              variant="inline"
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
              className={`-ml-2 h-auto! py-0.5 text-[26px]! leading-tight font-medium ${TITLE_TEXT}`}
            />
          </div>
          <div className="flex shrink-0 items-center gap-3 pt-1.5">
            {others.length > 0 && (
              <>
                <span className="flex items-center gap-1.5" title={t("viewing", { names: format.list(others) })}>
                  <Eye size={16} aria-hidden="true" className="text-zinc-400 dark:text-[#8b8b95]" />
                  <span className="sr-only">{t("viewing", { names: format.list(others) })}</span>
                  <AvatarStack names={others} size="base" />
                </span>
                <span aria-hidden="true" className="h-5 w-px bg-black/10 dark:bg-[#26262c]" />
              </>
            )}
            <StarButton starred={starred} onToggle={onToggleStar} size="md" />
          </div>
        </div>
        <p className={`text-[12.5px] ${LABEL_TEXT}`}>
          {t("openedBy", {
            opened: format.relativeTime(issue.createdAt, now),
            name: issue.createdBy,
            updated: format.relativeTime(issue.updatedAt, now),
          })}
        </p>
      </div>

      <div className="grid gap-8 @min-[860px]:grid-cols-[minmax(0,1fr)_360px]">
        {/* content */}
        <div className="flex min-w-0 flex-col gap-7">
          <section className={`${BOX} flex flex-col gap-1.5 px-4 pt-3 pb-2`}>
            <label htmlFor={id("body")} className={`px-2 text-xs font-medium ${LABEL_TEXT}`}>
              {t("description")}
            </label>
            <Textarea
              id={id("body")}
              variant="inline"
              resizable={false}
              rows={2}
              placeholder={t("descriptionPlaceholder")}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              onBlur={commitBody}
              className={`field-sizing-content min-h-12 text-sm leading-relaxed ${BODY_TEXT}`}
            />
            {!issue.body.trim() && (
              <div className={`flex flex-wrap items-center gap-1.5 px-2 pb-1 text-xs ${MUTED_TEXT}`}>
                {t("startFromTemplate")}
                {templates.map((template) => (
                  <Button key={template.id} size="sm" variant="secondary" className={`h-6! px-2! text-xs! ${OUTLINE_BUTTON}`} onClick={() => applyTemplate(template.id)}>
                    {template.name}
                  </Button>
                ))}
              </div>
            )}
          </section>

          <ApprovalsSection issue={issue} me={me} now={now} />

          <section aria-labelledby={id("checklist")} className="flex flex-col gap-3">
            <div className="flex items-baseline gap-2">
              <h2 id={id("checklist")} className={SECTION_TITLE}>
                {t("checklist")}
              </h2>
              {issue.tasks.length > 0 && (
                <span className={`font-mono text-xs ${LABEL_TEXT}`}>
                  {t("checklistProgress", { done: doneTasks, total: issue.tasks.length })}
                </span>
              )}
            </div>
            <div className={BOX}>
              {issue.tasks.length > 0 && (
                <ul className={`flex flex-col border-b px-4 py-2 ${DIVIDER}`}>
                  {issue.tasks.map((task) => (
                    <li key={task.id} className="group/task flex min-h-9 items-center gap-2">
                      <div className={`min-w-0 flex-1 text-sm ${task.done ? `line-through ${MUTED_TEXT}` : BODY_TEXT}`}>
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
                    </li>
                  ))}
                </ul>
              )}
              <div className="px-2 py-1.5">
                <Input
                  id={id("new-task")}
                  variant="inline"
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
                  className="hover:bg-transparent! focus:bg-transparent! dark:hover:bg-transparent! dark:focus:bg-transparent!"
                />
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-4">
            <IssueActivity issue={issue} issues={issues} me={me} now={now} onOpenIssue={onOpenIssue} />
            <CommentComposer issue={issue} me={me} team={meta.team} />
          </div>
        </div>

        {/* properties */}
        <aside aria-label={t("properties")} className="flex min-w-0 flex-col gap-4">
          <DetailsPanel issue={issue} issues={issues} meta={meta} me={me} now={now} onOpenIssue={onOpenIssue} />
          <SlaPanel issue={issue} now={now} />
          <SystemInfo issue={issue} now={now} />
        </aside>
      </div>
    </div>
  )
}
