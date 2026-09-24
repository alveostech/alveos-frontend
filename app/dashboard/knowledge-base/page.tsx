"use client"

import { useSession } from "@/app/_providers/session-provider"
import { KnowledgeBase } from "./KnowledgeBase"

const KnowledgeBasePage = () => {
  const { activeOrganizationId } = useSession()
  return <KnowledgeBase key={activeOrganizationId} />
}

export default KnowledgeBasePage
