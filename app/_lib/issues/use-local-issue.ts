"use client"

import { useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import type { IssueChecklistItemSchema } from "@/sdk/api"
import client from "@/sdk/client"
import { toChecklistEntry, toIssueField, toMessageEntry } from "./issue-detail-api"
import { notifyIssuesChanged } from "./issue-events"
import type {
  ChecklistEdit,
  ChecklistItemChange,
  ChecklistItemDetails,
  IssueConversationEntry,
  IssueChecklistEntry,
  IssueDetail,
  IssueEdit,
  OutgoingMessage,
} from "./types"

const nextId = (items: { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1

type LocalIssueState = {
  issue: IssueDetail
  /** What it started from: new data coming in starts it over. */
  source: IssueDetail
}

/** The `updateIssue` fields for an edit; `null` for a custom field, saved by its own route. */
const toUpdateBody = (change: IssueEdit) => {
  switch (change.kind) {
    case "status":
      return { statusId: change.status.id, reopenReason: change.reopenReason }
    case "priority":
      return { priority: change.priority }
    case "assignee":
      return { assigneeId: change.assignee?.id ?? null }
    case "due":
      return { due: change.due }
    case "labels":
      return { labels: change.labels }
    case "project":
      return { projectId: change.project?.id ?? null }
    case "field":
      return null
  }
}

/** The `IssueDetail` property each kind of edit changes. */
const EDITED_PROPERTY = {
  status: "status",
  priority: "priority",
  assignee: "assignee",
  due: "due",
  labels: "labels",
  project: "project",
  field: "fields",
} as const satisfies Record<IssueEdit["kind"], keyof IssueDetail>

/**
 * `issue` with a refused edit undone: the property goes back to what it was in `before`, unless
 * another edit changed it since (`edited` is the issue the edit made), and the edit's log line
 * (`entryId`) goes. Other edits made while it was saving stay.
 */
const undoEdit = (issue: IssueDetail, kind: IssueEdit["kind"], before: IssueDetail, edited: IssueDetail, entryId: number | undefined) => {
  const property = EDITED_PROPERTY[kind]
  const conversation = issue.conversation.filter((entry) => entry.id !== entryId)
  const changedSince = JSON.stringify(issue[property]) !== JSON.stringify(edited[property])
  return changedSince ? { ...issue, conversation } : { ...issue, conversation, [property]: before[property] }
}

/** What saving `details` changes on an item, for the activity log. */
const checklistChanges = (item: IssueChecklistEntry, details: ChecklistItemDetails) => {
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
  return changes
}

/**
 * A local copy of an issue that the page or drawer changes: property edits, messages sent and
 * checklist edits, shown at once. Starts over when another issue, or the same one loaded again,
 * comes in. For a `live` issue (from the API) they're saved too. Sources live apart, in `useIssueSources`.
 */
export const useLocalIssue = <Issue extends IssueDetail | null>(initialIssue: Issue, live = false) => {
  const { user } = useSession()
  const actor = user?.name ?? ""
  const [state, setState] = useState<LocalIssueState | null>(initialIssue && { issue: initialIssue, source: initialIssue })
  /** The API refused the last property edit, which was put back. */
  const [editFailed, setEditFailed] = useState(false)
  if (initialIssue && state?.source !== initialIssue) {
    setState({ issue: initialIssue, source: initialIssue })
    setEditFailed(false)
  }

  const update = (change: (current: LocalIssueState) => LocalIssueState) =>
    setState((current) => current && change(current))
  const updateIssue = (change: (issue: IssueDetail) => IssueDetail) =>
    update((current) => ({ ...current, issue: change(current.issue) }))

  /** Adds a message to the conversation, posted to the API for a live issue; resolves to whether it went. */
  const send = async({ body, internal, mentionedUserIds, attachments }: OutgoingMessage) => {
    const issue = state?.issue
    if (!issue) {
      return false
    }
    if (!live) {
      updateIssue((current) => ({
        ...current,
        conversation: [
          ...current.conversation,
          { id: nextId(current.conversation), at: new Date().toISOString(), kind: "message", author: actor, fromCustomer: false, internal, body, attachments },
        ],
      }))
      return true
    }
    try {
      const { status, data } = await client.issues.postIssueMessage({
        handler: { targetIssueId: issue.id },
        issueId: issue.id,
        body,
        internal,
        mentionedUserIds,
        attachmentIds: attachments.map((attachment) => attachment.id),
      })
      if (status !== 200) {
        return false
      }
      updateIssue((current) => ({ ...current, conversation: [...current.conversation, toMessageEntry(data, current.id)] }))
      notifyIssuesChanged()
      return true
    } catch {
      return false
    }
  }

  /** Changes the issue, unless another one came in while a save was on its way. */
  const updateIssueById = (issueId: number, change: (issue: IssueDetail) => IssueDetail) =>
    update((current) => (current.issue.id === issueId ? { ...current, issue: change(current.issue) } : current))

  const showNewChecklistItem = (issueId: number, item: IssueChecklistEntry) =>
    updateIssueById(issueId, (issue) => ({
      ...issue,
      checklistItems: [...issue.checklistItems, item],
      conversation: [
        ...issue.conversation,
        { id: nextId(issue.conversation), at: new Date().toISOString(), actor, kind: "checklistItemAdded", text: item.text },
      ],
    }))

  /** Shows an item's saved details; `text` is its wording before the save. */
  const showChecklistItemDetails = (issueId: number, item: IssueChecklistEntry, text: string, changes: ChecklistItemChange[]) =>
    updateIssueById(issueId, (issue) => ({
      ...issue,
      checklistItems: issue.checklistItems.map((current) => (current.id === item.id ? item : current)),
      conversation: [
        ...issue.conversation,
        { id: nextId(issue.conversation), at: new Date().toISOString(), actor, kind: "checklistItemUpdated", text, changes },
      ],
    }))

  const showChecklistItemDone = (issueId: number, itemId: number, doneAt: string | null) =>
    updateIssueById(issueId, (issue) => ({
      ...issue,
      checklistItems: issue.checklistItems.map((current) => (current.id === itemId ? { ...current, doneAt } : current)),
    }))

  /** Runs a checklist save; resolves to the saved item, or `null` with the warning shown if the API refuses it. */
  const saveChecklistItem = async(request: () => Promise<{ status: number, data: IssueChecklistItemSchema }>) => {
    setEditFailed(false)
    try {
      const { status, data } = await request()
      if (status === 200) {
        notifyIssuesChanged()
        return toChecklistEntry(data)
      }
    } catch {
      // handled below, like a refusal
    }
    setEditFailed(true)
    return null
  }

  /**
   * Changes the checklist by hand. Adding an item and saving its details are logged, one line
   * each; ticking it off isn't. For a live issue those two show once saved, so a refusal has
   * nothing to undo; a tick shows at once, and a refusal puts back only that item.
   */
  const editChecklist = (change: ChecklistEdit) => {
    const issue = state?.issue
    if (!issue) {
      return
    }
    const handler = { targetIssueId: issue.id }

    if (change.kind === "add") {
      const { text, assignee, due } = change
      if (!live) {
        showNewChecklistItem(issue.id, { id: nextId(issue.checklistItems), text, assignee, due, doneAt: null, reminder: false })
        return
      }
      void saveChecklistItem(() =>
        client.issues.createIssueChecklistItem({ handler, issueId: issue.id, text, assigneeId: assignee?.id ?? null, due }),
      ).then((saved) => {
        if (saved) {
          showNewChecklistItem(issue.id, saved)
        }
      })
      return
    }

    const item = issue.checklistItems.find((entry) => entry.id === change.itemId)
    if (!item) {
      return
    }
    const itemId = item.id

    if (change.kind === "toggle") {
      const { done } = change
      showChecklistItemDone(issue.id, itemId, done ? new Date().toISOString() : null)
      if (live) {
        void saveChecklistItem(() => client.issues.setIssueChecklistItemDone({ handler, issueId: issue.id, itemId, done })).then((saved) => {
          if (!saved) {
            showChecklistItemDone(issue.id, itemId, item.doneAt)
          }
        })
      }
      return
    }

    // A reminder is sent the morning the item is due: without a due date, there's none.
    const details = { ...change.details, reminder: change.details.due !== null && change.details.reminder }
    const changes = checklistChanges(item, details)
    if (changes.length === 0) {
      return
    }
    if (!live) {
      showChecklistItemDetails(issue.id, { ...item, ...details }, item.text, changes)
      return
    }
    void saveChecklistItem(() =>
      client.issues.updateIssueChecklistItem({
        handler,
        issueId: issue.id,
        itemId,
        text: details.text,
        assigneeId: details.assignee?.id ?? null,
        due: details.due,
        reminder: details.reminder,
      }),
    ).then((saved) => {
      if (saved) {
        showChecklistItemDetails(issue.id, saved, item.text, changes)
      }
    })
  }

  /** The issue with one property changed by hand and logged; the same issue when the value doesn't change. */
  const withEdit = (change: IssueEdit) =>
    ((issue: IssueDetail): IssueDetail => {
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
        case "project":
          if (change.project?.id === issue.project?.id) {
            return issue
          }
          next = { ...issue, project: change.project }
          entry = change.project
            ? { ...base, kind: "movedIntoProject", project: change.project.name }
            : { ...base, kind: "movedOutOfProject", project: issue.project?.name ?? "" }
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

  /** Saves an edit already shown (`edited`); if the API refuses it, only that edit is undone. */
  const save = async(before: IssueDetail, edited: IssueDetail, change: IssueEdit) => {
    const body = toUpdateBody(change)
    if (!body) {
      return
    }
    try {
      const { status } = await client.issues.updateIssue({ handler: { targetIssueId: before.id }, issueId: before.id, ...body })
      if (status === 200) {
        notifyIssuesChanged()
        return
      }
    } catch {
      // handled below, like a refusal
    }
    const entryId = edited.conversation.at(-1)?.id
    update((current) =>
      current.issue.id === before.id ? { ...current, issue: undoEdit(current.issue, change.kind, before, edited, entryId) } : current)
    setEditFailed(true)
  }

  /** Saves a custom field of a live issue, shown and logged once saved: a refusal has nothing to undo. */
  const saveField = async(issueId: number, change: Extract<IssueEdit, { kind: "field" }>) => {
    setEditFailed(false)
    try {
      const { status, data } = await client.issues.setIssueFieldValue({
        handler: { targetIssueId: issueId },
        issueId,
        fieldId: change.fieldId,
        ...(change.optionIds ? { optionIds: change.optionIds } : { value: change.value }),
      })
      if (status === 200) {
        const field = toIssueField(data)
        updateIssueById(issueId, (issue) => ({
          ...issue,
          fields: issue.fields.map((current) => (current.id === field.id ? field : current)),
          conversation: [
            ...issue.conversation,
            { id: nextId(issue.conversation), at: new Date().toISOString(), actor, kind: "fieldsSet", fields: [{ name: field.name, value: field.value ?? "" }] },
          ],
        }))
        notifyIssuesChanged()
        return
      }
    } catch {
      // handled below, like a refusal
    }
    setEditFailed(true)
  }

  /** Changes one property by hand and logs it, saving it for a live issue; a value that doesn't change does nothing. */
  const edit = (change: IssueEdit) => {
    const before = state?.issue
    if (!before) {
      return
    }
    if (change.kind === "field" && live) {
      if (before.fields.find((field) => field.id === change.fieldId)?.value !== change.value) {
        void saveField(before.id, change)
      }
      return
    }
    const next = withEdit(change)(before)
    if (next === before) {
      return
    }
    setEditFailed(false)
    updateIssue(() => next)
    if (live) {
      void save(before, next, change)
    }
  }

  return {
    /** `null` until an issue comes in. */
    issue: (state?.issue ?? initialIssue) as Issue,
    editFailed,
    send,
    editChecklist,
    edit,
  }
}
