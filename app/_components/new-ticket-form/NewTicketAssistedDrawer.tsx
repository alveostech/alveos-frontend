"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Copy, Sparkles, Ticket } from "lucide-react"
import { useTranslations } from "next-intl"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import { AiFillBar } from "@/app/_components/ai-fill-bar/AiFillBar"
import { AiFindingsCard } from "@/app/_components/ai-findings/AiFindingsCard"
import type { ChecklistItem } from "@/app/_components/checklist/Checklist"
import { mockAiFill } from "@/app/_lib/issues/mock-ai-fill"
import type { IssuePriority } from "@/app/_lib/issues/types"
import type { NewTicketDrawerProps } from "./NewTicketDrawer"
import { AttachmentsCard, ChecklistCard, DescriptionError, DetailsCard, NewTicketShell, TicketMainCard } from "./ticket-sections"
import { useNewTicketDraft } from "./use-new-ticket-draft"

/** The knowledge bases the assistant reads — fixtures until the backend serves them. */
const AI_SOURCES = ["Organization KB", "IT KB", "Support KB"]
/** Shorter descriptions don't say enough to fill anything in. */
const MIN_DESCRIPTION = 15
/** Pause after the last keystroke before the assistant fills the form in. */
const TYPING_PAUSE_MS = 1000
/** How long the mock assistant "thinks". */
const FILL_MS = 700

/** The fields a fill overwrites, kept so Undo can put them back. */
type FillSnapshot = { priority: IssuePriority, due: string, needsApproval: boolean, tasks: ChecklistItem[] }

/**
 * The second step of "Form + AI Assistant": you write the description, the assistant fills
 * in the rest and shows what it found. Creation only — an existing ticket opens in `IssueDetail`.
 */
export const NewTicketAssistedDrawer = ({ open, onClose, initial, requester, onCreate }: NewTicketDrawerProps) => {
  const t = useTranslations("newTicketForm")
  const tModes = useTranslations("newIssueModal.mode")
  const draft = useNewTicketDraft(open, initial)
  const { ids, body, bodyError } = draft
  const [filling, setFilling] = useState(false)
  const [filled, setFilled] = useState<number | null>(null)
  const [snapshot, setSnapshot] = useState<FillSnapshot | null>(null)
  // The description the last fill read: the assistant fills again only when it changes.
  const [filledBody, setFilledBody] = useState("")
  const [wasOpen, setWasOpen] = useState(open)
  const fillTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setFilling(false)
      setFilled(null)
      setSnapshot(null)
      setFilledBody("")
    }
  }

  const fill = () => {
    setSnapshot({ priority: draft.priority, due: draft.due, needsApproval: draft.needsApproval, tasks: draft.tasks })
    setFilledBody(body)
    setFilling(true)
    const { title } = draft
    clearTimeout(fillTimer.current)
    fillTimer.current = setTimeout(() => {
      const result = mockAiFill(title, body, new Date())
      draft.setPriority(result.priority)
      draft.setDue(result.due)
      draft.setNeedsApproval(result.needsApproval)
      draft.setTasks(result.tasks.map((text) => ({ id: crypto.randomUUID(), text, done: false })))
      // Priority, due date and approval, plus the checklist when it has items.
      setFilled(3 + (result.tasks.length > 0 ? 1 : 0))
      setFilling(false)
    }, FILL_MS)
  }

  const undo = () => {
    if (snapshot) {
      draft.setPriority(snapshot.priority)
      draft.setDue(snapshot.due)
      draft.setNeedsApproval(snapshot.needsApproval)
      draft.setTasks(snapshot.tasks)
    }
    setSnapshot(null)
    setFilled(null)
  }

  const fillAfterTyping = useEffectEvent(fill)

  useEffect(() => {
    if (!open || filling || body.trim().length < MIN_DESCRIPTION || body === filledBody) {
      return
    }
    const timer = setTimeout(fillAfterTyping, TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [open, filling, body, filledBody])

  // A fill still running when the drawer closes must not land in the next ticket.
  useEffect(() => {
    if (!open) {
      clearTimeout(fillTimer.current)
    }
  }, [open])

  const filledBadge = filled !== null ? <AiBadge size="sm">{t("filledByAi")}</AiBadge> : null
  const hintId = `${ids.body}-hint`

  return (
    <NewTicketShell open={open} onClose={onClose} onSubmit={(event) => draft.submit(event, onCreate)}>
      <TicketMainCard draft={draft} extraChip={<AiBadge>{tModes("assisted")}</AiBadge>}>
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#E6F4F2] text-[#0B6670]">
            <Sparkles className="size-4" strokeWidth={2} />
          </span>
          <div className="flex flex-col gap-0.5">
            <label htmlFor={ids.body} className={`text-[13px] font-semibold ${bodyError ? "text-[#B3261E]" : "text-[#12201F]"}`}>
              {t("description")}
              <span aria-hidden className="text-[#B3261E]"> *</span>
            </label>
            <p id={hintId} className="text-xs text-[#4F6260]">
              {t("assistedDescriptionHint")}
            </p>
          </div>
        </div>
        <textarea
          id={ids.body}
          rows={4}
          required
          aria-invalid={bodyError || undefined}
          aria-describedby={bodyError ? `${hintId} ${ids.bodyError}` : hintId}
          placeholder={t("descriptionPlaceholder")}
          value={body}
          onChange={(event) => draft.setBody(event.target.value)}
          className={`block w-full resize-y rounded-[10px] border-[1.5px] bg-white px-3.5 py-3 text-[15px] leading-[1.6] text-[#12201F] outline-none placeholder:text-[#8A9A98] focus:border-[#0B6670] focus:shadow-[0_0_0_3px_#DDEFEC] ${
            bodyError ? "border-[#B3261E]" : "border-[#DCE4E3] hover:border-[#C9D4D3]"
          }`}
        />
        <DescriptionError draft={draft} />
        <AiFillBar sources={AI_SOURCES} filled={filled} filling={filling} onUndo={undo} onFillAgain={fill} />
      </TicketMainCard>
      <AiFindingsCard
        headline={t("aiFindingsHeadline")}
        findings={[
          { id: "similar", icon: Ticket, label: t("similarTickets") },
          { id: "duplicates", icon: Copy, label: t("duplicates") },
        ]}
      />
      <DetailsCard draft={draft} requester={requester} badge={filledBadge} />
      <ChecklistCard draft={draft} badge={filledBadge} />
      <AttachmentsCard draft={draft} />
    </NewTicketShell>
  )
}
