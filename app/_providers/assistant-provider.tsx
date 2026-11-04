"use client"

import { createContext, useContext, type ReactNode } from "react"
import { useAssistant } from "@/app/_lib/assistant/use-assistant"

const AssistantContext = createContext<ReturnType<typeof useAssistant> | null>(null)

/** The conversation with Alvy, shared across the dashboard: the home's panel and the Alvy page continue the same one. */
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
