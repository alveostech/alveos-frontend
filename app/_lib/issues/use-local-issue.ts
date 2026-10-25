"use client"

import { useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import { mockSourceReview } from "./source-review-mock"
import type {
  ChangeDecision,
  ChecklistEdit,
  ChecklistItemChange,
  IssueConversationEntry,
  IssueChecklistEntry,
  IssueDetail,
  IssueEdit,
  IssueSource,
  IssueSourceKind,
} from "./types"

/** How long an attached file shows as processing before its change set is ready. */
const PROCESSING_MS = 3000

const kindOf = (file: File): IssueSourceKind => {
  if (file.type.startsWith("video/")) {
    return "video"
  }
  if (file.type.startsWith("audio/")) {
    return "audio"
  }
  if (file.type === "message/rfc822" || file.name.toLowerCase().endsWith(".eml")) {
    return "email"
  }
  return "document"
}

const nextId = (items: { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1

type LocalIssueState = {
  issue: IssueDetail
  /** Reviews saved for later, by source id. */
  drafts: Record<number, ChangeDecision[]>
}

/**
 * A local copy of an issue that the page or drawer changes: messages sent,
 * checklist edits, attached sources, and the changes applied from a source's
 * review. Starts over when another issue comes in (e.g. the drawer shows
 * another one). Nothing is saved until the API has issue endpoints.
 */
export const useLocalIssue = <Issue extends IssueDetail | null>(initialIssue: Issue) => {
  const { user } = useSession()
  const actor = user?.name ?? ""
  const [state, setState] = useState<LocalIssueState | null>(initialIssue && { issue: initialIssue, drafts: {} })
  if (initialIssue && state?.issue.id !== initialIssue.id) {
    setState({ issue: initialIssue, drafts: {} })
  }

  const update = (change: (current: LocalIssueState) => LocalIssueState) =>
    setState((current) => current && change(current))
  const updateIssue = (change: (issue: IssueDetail) => IssueDetail) =>
    update((current) => ({ ...current, issue: change(current.issue) }))

  const processing = state?.issue.sources.some((source) => source.state === "processing") ?? false

  // Attached files get their change set after a moment, as if processed.
  useEffect(() => {
    if (!processing) {
      return
    }
    const timeout = setTimeout(
      () =>
        setState((current) =>
          current && {
            ...current,
            issue: {
              ...current.issue,
              sources: current.issue.sources.map((source) =>
                source.state === "processing"
                  ? { ...source, state: "toReview", proposedChanges: mockSourceReview(current.issue, source).changes.length }
                  : source,
              ),
            },
          },
        ),
      PROCESSING_MS,
    )
    return () => clearTimeout(timeout)
  }, [processing])

  const send = ({ body, internal }: { body: string, internal: boolean }) =>
    updateIssue((issue) => ({
      ...issue,
      conversation: [
        ...issue.conversation,
        { id: nextId(issue.conversation), at: new Date().toISOString(), kind: "message", author: actor, fromCustomer: false, internal, body },
      ],
    }))

  /** Changes the checklist by hand. Adding an item and saving its details are logged, one line each; ticking it off isn't. */
  const editChecklist = (change: ChecklistEdit) =>
    updateIssue((issue) => {
      const base = { id: nextId(issue.conversation), at: new Date().toISOString(), actor }
      if (change.kind === "add") {
        const item: IssueChecklistEntry = { id: nextId(issue.checklistItems), text: change.text, assignee: change.assignee, due: change.due, doneAt: null, reminder: false }
        return {
          ...issue,
          checklistItems: [...issue.checklistItems, item],
          conversation: [...issue.conversation, { ...base, kind: "checklistItemAdded", text: change.text }],
        }
      }

      const item = issue.checklistItems.find((entry) => entry.id === change.itemId)
      if (!item) {
        return issue
      }
      if (change.kind === "toggle") {
        const next = { ...item, doneAt: change.done ? new Date().toISOString() : null }
        return { ...issue, checklistItems: issue.checklistItems.map((current) => (current.id === item.id ? next : current)) }
      }

      // A reminder is sent the morning the item is due: without a due date, there's none.
      const details = { ...change.details, reminder: change.details.due !== null && change.details.reminder }
      const changes: ChecklistItemChange[] = []
      if (details.text !== item.text) {
        changes.push({ kind: "text", text: details.text })
      }
      if (details.assignee?.id !== item.assignee?.id) {
        changes.push({ kind: "owner", owner: details.assignee?.name ?? null })
      }
      if (details.due !== item.due) {
        changes.push({ kind: "due", due: details.due })
      }
      if (details.reminder !== item.reminder) {
        changes.push({ kind: "reminder", reminder: details.reminder })
      }
      if (changes.length === 0) {
        return issue
      }
      return {
        ...issue,
        checklistItems: issue.checklistItems.map((current) => (current.id === item.id ? { ...item, ...details } : current)),
        conversation: [...issue.conversation, { ...base, kind: "checklistItemUpdated", text: item.text, changes }],
      }
    })

  const attach = (files: File[]) =>
    updateIssue((issue) => {
      const firstId = nextId(issue.sources)
      return {
        ...issue,
        sources: [
          ...issue.sources,
          ...files.map((file, index): IssueSource => ({
            id: firstId + index,
            title: file.name,
            kind: kindOf(file),
            uploadedBy: actor,
            state: "processing",
          })),
        ],
      }
    })

  /** Changes one property by hand and logs it; a value that doesn't change does nothing. */
  const edit = (change: IssueEdit) =>
    updateIssue((issue) => {
      const base = { id: nextId(issue.conversation), at: new Date().toISOString(), actor }
      let next: IssueDetail
      let entry: IssueConversationEntry
      switch (change.kind) {
        case "status":
          if (change.status.id === issue.status.id) {
            return issue
          }
          next = { ...issue, status: change.status }
          entry = { ...base, kind: "statusChanged", status: change.status.name }
          break
        case "priority":
          if (change.priority === issue.priority) {
            return issue
          }
          next = { ...issue, priority: change.priority }
          entry = { ...base, kind: "priorityChanged", priority: change.priority }
          break
        case "assignee":
          if (change.assignee?.id === issue.assignee?.id) {
            return issue
          }
          next = { ...issue, assignee: change.assignee }
          entry = { ...base, kind: "assigneeChanged", assignee: change.assignee?.name ?? null }
          break
        case "due":
          if (change.due === issue.due) {
            return issue
          }
          next = { ...issue, due: change.due }
          entry = { ...base, kind: "dueChanged", due: change.due }
          break
        case "labels":
          if (change.labels.join() === issue.labels.join()) {
            return issue
          }
          next = { ...issue, labels: change.labels }
          entry = { ...base, kind: "labelsChanged", labels: change.labels }
          break
        case "field": {
          const field = issue.fields.find((item) => item.id === change.fieldId)
          if (!field || field.value === change.value) {
            return issue
          }
          next = { ...issue, fields: issue.fields.map((item) => (item.id === field.id ? { ...item, value: change.value } : item)) }
          entry = { ...base, kind: "fieldsSet", fields: [{ name: field.name, value: change.value ?? "" }] }
          break
        }
      }
      return { ...next, conversation: [...issue.conversation, entry] }
    })

  const saveDraft = (sourceId: number, decisions: ChangeDecision[]) =>
    update((current) => ({ ...current, drafts: { ...current.drafts, [sourceId]: decisions } }))

  /**
   * Applies the accepted changes of `source`'s review to the issue, each logged
   * as coming from the source at its moment (`timed` sources only), and marks
   * the source processed. Rejected changes are dropped.
   */
  const applyReview = (source: IssueSource, decisions: ChangeDecision[], timed: boolean) =>
    update(({ issue, drafts }) => {
      const accepted = decisions.filter((decision) => decision.accepted).map((decision) => decision.change)
      const now = new Date().toISOString()
      let next = { ...issue }
      const entries: IssueConversationEntry[] = []
      const log = (entry: IssueConversationEntry) => entries.push(entry)

      for (const change of accepted) {
        const base = { id: nextId([...issue.conversation, ...entries]), at: now, source: { title: source.title, at: timed ? change.at : null } }
        switch (change.kind) {
          case "note":
            log({ ...base, kind: "message", author: actor, fromCustomer: false, internal: true, body: change.body })
            break
          case "field":
            next = { ...next, fields: next.fields.map((field) => (field.id === change.fieldId ? { ...field, value: change.to } : field)) }
            log({ ...base, kind: "fieldsSet", actor, fields: [{ name: change.name, value: change.to }] })
            break
          case "checklistItem":
            next = {
              ...next,
              checklistItems: [
                ...next.checklistItems,
                { id: nextId(next.checklistItems), text: change.text, assignee: change.assignee, due: change.due, doneAt: null, reminder: change.reminder },
              ],
            }
            log({ ...base, kind: "checklistItemAdded", actor, text: change.text })
            break
          case "status":
            next = { ...next, status: change.to }
            log({ ...base, kind: "statusChanged", actor, status: change.to.name })
            break
          case "assignee":
            next = { ...next, assignee: change.to }
            log({ ...base, kind: "assigneeChanged", actor, assignee: change.to.name })
            break
          case "priority":
            next = { ...next, priority: change.to }
            log({ ...base, kind: "priorityChanged", actor, priority: change.to })
            break
          case "otherIssue":
            log({ ...base, kind: "otherIssueUpdated", actor, issueTitle: change.issue.title, department: change.department })
            break
          case "newIssue":
            log({ ...base, kind: "issueCreated", actor, title: change.title, type: change.type, department: change.department })
            break
        }
      }

      const remainingDrafts = { ...drafts }
      delete remainingDrafts[source.id]
      return {
        drafts: remainingDrafts,
        issue: {
          ...next,
          conversation: [...next.conversation, ...entries],
          sources: next.sources.map((item) =>
            item.id === source.id ? { ...item, state: "processed", appliedChanges: accepted } : item,
          ),
        },
      }
    })

  return {
    /** `null` until an issue comes in. */
    issue: (state?.issue ?? initialIssue) as Issue,
    drafts: state?.drafts ?? {},
    send,
    editChecklist,
    edit,
    attach,
    saveDraft,
    applyReview,
  }
}
