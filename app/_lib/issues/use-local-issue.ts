"use client"

import { useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import type { IssueChecklistItemSchema } from "@/sdk/api"
import client from "@/sdk/client"
import { reviewIssueSource } from "./issue-ai"
import { toChecklistEntry, toIssueField, toMessageEntry } from "./issue-detail-api"
import { notifyIssuesChanged } from "./issue-events"
import { mockSourceReview } from "./source-review-mock"
import type {
  ChangeDecision,
  ChecklistEdit,
  ChecklistItemChange,
  ChecklistItemDetails,
  IssueConversationEntry,
  IssueChecklistEntry,
  IssueDetail,
  IssueEdit,
  IssueSource,
  IssueSourceKind,
  OutgoingMessage,
  ProposedChange,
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
  /** What it started from: new data coming in starts it over. */
  source: IssueDetail
  /** Reviews saved for later, by source id. */
  drafts: Record<number, ChangeDecision[]>
}

/** The `updateIssue` fields for an edit; `null` for a custom field, saved by its own route. */
const toUpdateBody = (change: IssueEdit) => {
  switch (change.kind) {
    case "status":
      return { statusId: change.status.id }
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
 * A local copy of an issue that the page or drawer changes: messages sent,
 * checklist edits, attached sources, and the changes applied from a source's
 * review. Starts over when another issue, or the same one loaded again, comes in. For a `live` issue (from the API) property edits, messages and
 * checklist edits are saved; everything else stays local until the API has it.
 */
export const useLocalIssue = <Issue extends IssueDetail | null>(initialIssue: Issue, live = false) => {
  const { user } = useSession()
  const actor = user?.name ?? ""
  const [state, setState] = useState<LocalIssueState | null>(initialIssue && { issue: initialIssue, source: initialIssue, drafts: {} })
  /** The API refused the last property edit, which was put back. */
  const [editFailed, setEditFailed] = useState(false)
  if (initialIssue && state?.source !== initialIssue) {
    setState({ issue: initialIssue, source: initialIssue, drafts: {} })
    setEditFailed(false)
  }

  const update = (change: (current: LocalIssueState) => LocalIssueState) =>
    setState((current) => current && change(current))
  const updateIssue = (change: (issue: IssueDetail) => IssueDetail) =>
    update((current) => ({ ...current, issue: change(current.issue) }))

  const processing = state?.issue.sources.some((source) => source.state === "processing") ?? false

  // A mock issue's attached files get their change set after a moment, as if processed; a live issue's go to the API.
  useEffect(() => {
    if (!processing || live) {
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
  }, [processing, live])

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

  /**
   * Adds files as sources, processing. A live issue's are uploaded and read by the language model, each
   * becoming ready to review (or failed) on its own; a mock issue's get a mock change set after a moment.
   */
  const attach = (files: File[]) => {
    const issue = state?.issue
    if (!issue) {
      return
    }
    const firstId = nextId(issue.sources)
    const added = files.map((file, index) => ({
      file,
      source: { id: firstId + index, title: file.name, kind: kindOf(file), uploadedBy: actor, state: "processing" } satisfies IssueSource,
    }))
    updateIssue((current) => ({ ...current, sources: [...current.sources, ...added.map(({ source }) => source)] }))
    if (!live) {
      return
    }
    for (const { file, source } of added) {
      void reviewIssueSource(issue, file).then((result) =>
        updateIssueById(issue.id, (current) => ({
          ...current,
          sources: current.sources.map((item): IssueSource => {
            if (item.id !== source.id) {
              return item
            }
            return "review" in result
              ? { ...item, state: "toReview", proposedChanges: result.review.changes.length, review: result.review }
              : { ...item, state: "failed", reason: result.failure }
          }),
        })),
      )
    }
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

  const saveDraft = (sourceId: number, decisions: ChangeDecision[]) =>
    update((current) => ({ ...current, drafts: { ...current.drafts, [sourceId]: decisions } }))

  /** Saves the accepted changes of a live issue's source review, which the issue already shows; a refusal shows the warning. */
  const saveReviewChanges = async(issue: IssueDetail, changes: ProposedChange[]) => {
    const handler = { targetIssueId: issue.id }
    const issueId = issue.id
    const properties: { statusId?: number, assigneeId?: number, priority?: IssueDetail["priority"] } = {}
    const requests: Promise<{ status: number }>[] = []
    for (const change of changes) {
      switch (change.kind) {
        case "note":
          requests.push(client.issues.postIssueMessage({ handler, issueId, body: change.body, internal: true, mentionedUserIds: [], attachmentIds: [] }))
          break
        case "field":
          requests.push(client.issues.setIssueFieldValue({
            handler,
            issueId,
            fieldId: change.fieldId,
            ...(change.optionIds ? { optionIds: change.optionIds } : { value: change.to }),
          }))
          break
        case "checklistItem":
          requests.push(client.issues.createIssueChecklistItem({
            handler,
            issueId,
            text: change.text,
            assigneeId: change.assignee?.id ?? null,
            due: change.due,
            reminder: change.due !== null && change.reminder,
          }))
          break
        case "status":
          properties.statusId = change.to.id
          break
        case "assignee":
          properties.assigneeId = change.to.id
          break
        case "priority":
          properties.priority = change.to
          break
        case "newIssue":
          requests.push(client.issues.createIssue({
            handler: { targetDepartmentId: issue.department.id },
            title: change.title,
            description: change.title,
            typeId: issue.type.id,
            priority: issue.priority,
          }))
          break
        case "otherIssue":
          // the API doesn't propose these
          break
      }
    }
    if (Object.keys(properties).length > 0) {
      requests.push(client.issues.updateIssue({ handler, issueId, ...properties }))
    }

    setEditFailed(false)
    const saved = await Promise.all(requests.map((request) => request.then(({ status }) => status === 200, () => false)))
    if (saved.includes(false)) {
      setEditFailed(true)
    }
    notifyIssuesChanged()
  }

  /**
   * Applies the accepted changes of `source`'s review to the issue, each logged
   * as coming from the source at its moment (`timed` sources only), and marks
   * the source processed. Rejected changes are dropped. A live issue's are saved too.
   */
  const applyReview = (source: IssueSource, decisions: ChangeDecision[], timed: boolean) => {
    const accepted = decisions.filter((decision) => decision.accepted).map((decision) => decision.change)
    if (live && state) {
      void saveReviewChanges(state.issue, accepted)
    }
    update(({ issue, source: loaded, drafts }) => {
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
        source: loaded,
        issue: {
          ...next,
          conversation: [...next.conversation, ...entries],
          sources: next.sources.map((item) =>
            item.id === source.id ? { ...item, state: "processed", appliedChanges: accepted } : item,
          ),
        },
      }
    })
  }

  return {
    /** `null` until an issue comes in. */
    issue: (state?.issue ?? initialIssue) as Issue,
    drafts: state?.drafts ?? {},
    editFailed,
    send,
    editChecklist,
    edit,
    attach,
    saveDraft,
    applyReview,
  }
}
