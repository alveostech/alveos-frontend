"use client"

import { useTranslations } from "next-intl"
import { StageProgress } from "@/app/_components/ticket-workflow/StageProgress"
import { TicketActions } from "@/app/_components/ticket-workflow/TicketActions"
import type { Issue } from "@/app/_lib/issues/types"
import { BOX, LABEL_TEXT } from "./styles"

type FlowPanelProps = {
  issue: Issue
  me: string
  now: number
  onOpenIssue: (id: number) => void
}

/**
 * Where the ticket is: the steps, a line on what the current one means and the
 * moves that lead on. The page's only status indicator.
 */
export const FlowPanel = ({ issue, me, now, onOpenIssue }: FlowPanelProps) => {
  const t = useTranslations("issueDetail.flow")
  const tTicket = useTranslations("ticket")
  const { stage, waitReason } = issue.ticket

  const note =
    stage === "approval"
      ? t("approval")
      : stage === "waiting" && waitReason
        ? tTicket("progress.waiting", { reason: tTicket(`waitReason.${waitReason}`) })
        : stage === "rejected"
          ? tTicket("actions.hint.rejected")
          : stage === "closed"
            ? tTicket("actions.hint.closed")
            : null

  return (
    <section aria-label={t("label")} className={`${BOX} flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3`}>
      <StageProgress issue={issue} now={now} />
      {note && <p className={`min-w-48 flex-1 text-[12.5px] ${LABEL_TEXT}`}>{note}</p>}
      {/* Approvals move the ticket on by themselves: nothing to press meanwhile. */}
      {stage !== "approval" && (
        <div className="ml-auto">
          <TicketActions issue={issue} me={me} now={now} onOpenIssue={onOpenIssue} />
        </div>
      )}
    </section>
  )
}
