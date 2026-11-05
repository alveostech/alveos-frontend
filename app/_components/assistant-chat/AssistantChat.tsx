"use client"

import { RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { AskBar, type AskBarProps } from "@/app/_components/ask-bar/AskBar"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import type { AssistantExchange } from "@/app/_lib/assistant/assistant-exchange"
import { AssistantConversation } from "./AssistantConversation"

type AssistantChatProps = {
  open: boolean
  onClose: () => void
  /** Oldest first. */
  exchanges: AssistantExchange[]
  onAsk: (question: string) => void
  /** Clears the conversation; without it, there's no "New chat" button. */
  onNewChat?: () => void
  /** The files going with the next question; without it, there's no attaching files. */
  attachments?: AskBarProps["attachments"]
  /** Settle an action Alvy proposed; `false` when the API refused or couldn't be reached. */
  onConfirmAction: (actionId: number) => Promise<boolean>
  onDismissAction: (actionId: number) => Promise<boolean>
}

/** A full-screen conversation with Alvy in a modal, the ask bar below. */
export const AssistantChat = ({ open, onClose, exchanges, onAsk, onNewChat, attachments, onConfirmAction, onDismissAction }: AssistantChatProps) => {
  const t = useTranslations("assistantChat")

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      title={t("title")}
      description={t("description")}
      headerActions={
        onNewChat && exchanges.length > 0 && (
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onNewChat}>
            {t("newChat")}
          </Button>
        )
      }
      footer={
        <div className="mx-auto w-full max-w-3xl">
          {/* "Ask a follow-up" only once there's something to follow up on. */}
          <AskBar placeholder={exchanges.length > 0 ? t("placeholder") : undefined} onAsk={onAsk} attachments={attachments} />
        </div>
      }
    >
      <AssistantConversation exchanges={exchanges} active={open} onConfirmAction={onConfirmAction} onDismissAction={onDismissAction} />
    </Modal>
  )
}
