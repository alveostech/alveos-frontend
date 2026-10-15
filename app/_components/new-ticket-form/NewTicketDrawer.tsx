"use client"

import { useTranslations } from "next-intl"
import type { NewIssueDraft } from "@/app/_components/new-issue-modal/NewIssueModal"
import { RichTextInput } from "@/app/_components/rich-text-input/RichTextInput"
import { AttachmentsCard, ChecklistCard, DescriptionError, DetailsCard, NewTicketShell, TicketMainCard } from "./ticket-sections"
import { useNewTicketDraft, type NewTicket } from "./use-new-ticket-draft"

export type NewTicketDrawerProps = {
  open: boolean
  onClose: () => void
  /** What the first step picked; the parent keeps it through the exit animation. */
  initial: NewIssueDraft | null
  /** The person creating the ticket, the first requester. */
  requester: string
  onCreate: (ticket: NewTicket) => void
}

/**
 * The second step of "Form only": the whole ticket, filled in by hand before it exists.
 * Creation only — an existing ticket opens in `IssueDetail`.
 */
export const NewTicketDrawer = ({ open, onClose, initial, requester, onCreate }: NewTicketDrawerProps) => {
  const t = useTranslations("newTicketForm")
  const draft = useNewTicketDraft(open, initial)
  const { ids, bodyError } = draft

  return (
    <NewTicketShell open={open} onClose={onClose} onSubmit={(event) => draft.submit(event, onCreate)}>
      <TicketMainCard draft={draft}>
        <label htmlFor={ids.body} className={`text-[13px] font-semibold ${bodyError ? "text-[#B3261E]" : "text-[#12201F]"}`}>
          {t("description")}
          <span aria-hidden className="text-[#B3261E]"> *</span>
        </label>
        <RichTextInput
          id={ids.body}
          required
          value={draft.body}
          onChange={draft.setBody}
          placeholder={t("descriptionPlaceholder")}
          invalid={bodyError}
          describedBy={bodyError ? ids.bodyError : undefined}
        />
        <DescriptionError draft={draft} />
      </TicketMainCard>
      <DetailsCard draft={draft} requester={requester} />
      <ChecklistCard draft={draft} />
      <AttachmentsCard draft={draft} />
    </NewTicketShell>
  )
}
