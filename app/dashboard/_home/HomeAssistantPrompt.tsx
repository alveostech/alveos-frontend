"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { useAlvyFiles } from "@/app/_components/alvy-composer/use-alvy-files"
import { AskBar } from "@/app/_components/ask-bar/AskBar"
import { AssistantChat } from "@/app/_components/assistant-chat/AssistantChat"
import { Button } from "@/app/_components/button/Button"
import { useQuickAssistant } from "@/app/_lib/assistant/use-quick-assistant"

const FOCUS_RING_CLASSES = "outline-none focus-visible:ring-2 focus-visible:ring-[#E3B400]/60"

const SUGGESTION_CLASSES = `h-auto! border-white/8! bg-[#1f1f22]! px-4! py-[9px]! text-[13px]! text-[#f4f4f5]! hover:bg-white/10! ${FOCUS_RING_CLASSES}`

/**
 * The bottom of the home's assistant card: suggested questions and the ask bar. Asking opens a quick
 * conversation full screen, not saved in Alvy's history; closing it keeps the conversation while the
 * home is open, the next question continues it.
 */
export const HomeAssistantPrompt = () => {
  const t = useTranslations("home.assistant")
  const { exchanges, ask, reset, confirm, dismiss } = useQuickAssistant()
  const [chatOpen, setChatOpen] = useState(false)
  // one set for both bars: only one is on screen at a time
  const { files, ready, rejected, add, remove, clear } = useAlvyFiles()
  const attachments = { files, rejected, onAdd: add, onRemove: remove }

  // the bars only send once every file is uploaded; failed ones stay behind
  const askWithFiles = (question: string) => {
    clear()
    void ask(question, ready)
  }

  const askInChat = (question: string) => {
    setChatOpen(true)
    askWithFiles(question)
  }

  const suggestions = [t("suggestions.needsMe"), t("suggestions.recurringProblems"), t("suggestions.weekSummary")]

  return (
    <div className="mt-auto flex flex-col gap-3 pt-3">
      <div className="flex flex-col items-start gap-2">
        <span className="text-[13px] text-[#a1a1aa]">{t("tryAsking")}</span>
        {suggestions.map((suggestion) => (
          <Button key={suggestion} variant="surface" size="sm" pill className={SUGGESTION_CLASSES} onClick={() => askInChat(suggestion)}>
            {suggestion}
          </Button>
        ))}
      </div>

      <AskBar onAsk={askInChat} attachments={attachments} />

      <AssistantChat
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        exchanges={exchanges}
        onAsk={askWithFiles}
        onNewChat={reset}
        attachments={attachments}
        onConfirmAction={confirm}
        onDismissAction={dismiss}
      />
    </div>
  )
}
