"use client"

import { useId, useState, type FormEvent } from "react"
import type { ChecklistItem } from "@/app/_components/checklist/Checklist"
import { CREATE_TYPES, type NewIssueDraft } from "@/app/_components/new-issue-modal/NewIssueModal"
import type { IssuePriority, TicketAudience } from "@/app/_lib/issues/types"
import type { CreateType } from "./styles"

export type NewTicket = NewIssueDraft & {
  /** Markdown. */
  body: string
  priority: IssuePriority
  /** `YYYY-MM-DD`. */
  due: string | null
  tasks: ChecklistItem[]
  favorite: boolean
}

/**
 * Everything a new ticket holds while it's being filled in, shared by both creation drawers.
 * Resets on each opening from what the first step picked.
 */
export const useNewTicketDraft = (open: boolean, initial: NewIssueDraft | null) => {
  const id = useId()
  const [title, setTitle] = useState("")
  const [audience, setAudience] = useState<TicketAudience>("internal")
  const [type, setType] = useState<CreateType>("service_request")
  const [favorite, setFavorite] = useState(false)
  const [body, setBody] = useState("")
  const [customer, setCustomer] = useState("")
  const [needsApproval, setNeedsApproval] = useState(false)
  const [priority, setPriority] = useState<IssuePriority>("medium")
  const [due, setDue] = useState("")
  const [tasks, setTasks] = useState<ChecklistItem[]>([])
  const [files, setFiles] = useState<File[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTitle(initial?.title ?? "")
      setAudience(initial?.audience ?? "internal")
      setType(CREATE_TYPES.find((value) => value === initial?.type) ?? "service_request")
      setFavorite(false)
      setBody("")
      setCustomer("")
      setNeedsApproval(false)
      setPriority("medium")
      setDue("")
      setTasks([])
      setFiles([])
      setShowErrors(false)
    }
  }

  const ids = {
    title: `${id}-title`,
    titleError: `${id}-title-error`,
    body: `${id}-body`,
    bodyError: `${id}-body-error`,
    type: `${id}-type`,
    customer: `${id}-customer`,
    approval: `${id}-approval`,
    priority: `${id}-priority`,
    due: `${id}-due`,
    tasks: `${id}-tasks`,
    files: `${id}-files`,
  }

  /** Checks the required fields and hands the ticket over, or shows what's missing. */
  const submit = (event: FormEvent, onCreate: (ticket: NewTicket) => void) => {
    event.preventDefault()
    if (!title.trim() || !body.trim()) {
      setShowErrors(true)
      // An empty title opens its own box for editing; see `TitleBox`.
      if (title.trim()) {
        document.getElementById(ids.body)?.focus()
      }
      return
    }
    onCreate({ title: title.trim(), audience, type, body: body.trim(), priority, due: due || null, tasks, favorite })
  }

  return {
    ids,
    title,
    setTitle,
    audience,
    setAudience,
    type,
    setType,
    favorite,
    setFavorite,
    body,
    setBody,
    customer,
    setCustomer,
    needsApproval,
    setNeedsApproval,
    priority,
    setPriority,
    due,
    setDue,
    tasks,
    setTasks,
    files,
    setFiles,
    titleError: showErrors && !title.trim(),
    bodyError: showErrors && !body.trim(),
    submit,
  }
}

export type NewTicketDraft = ReturnType<typeof useNewTicketDraft>
