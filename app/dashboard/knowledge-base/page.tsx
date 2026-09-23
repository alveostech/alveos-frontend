"use client"

import { useSession } from "@/app/_providers/session-provider"
import { KnowledgeBase } from "./KnowledgeBase"

export default function KnowledgeBasePage() {
  const { activeOrganizationId } = useSession()
  return <KnowledgeBase key={activeOrganizationId} />
}
