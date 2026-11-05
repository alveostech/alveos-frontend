"use client"

import { createContext, useContext, type ReactNode } from "react"
import { useAssistant } from "@/app/_lib/assistant/use-assistant"

const AssistantContext = createContext<ReturnType<typeof useAssistant> | null>(null)

/** Alvy's saved conversations and the one on the Alvy page, kept across the dashboard's pages. The home's quick questions are apart (`useQuickAssistant`). */
export const AssistantProvider = ({ children }: { children: ReactNode }) => (
  <AssistantContext.Provider value={useAssistant()}>{children}</AssistantContext.Provider>
)

export const useAssistantConversation = () => {
  const conversation = useContext(AssistantContext)
  if (!conversation) {
    throw new Error("useAssistantConversation must be used within an AssistantProvider")
  }
  return conversation
}
