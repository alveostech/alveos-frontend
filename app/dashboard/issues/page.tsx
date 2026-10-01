"use client"

import { useSession } from "@/app/_providers/session-provider"
import { Issues } from "./Issues"

const IssuesPage = () => {
  const { activeOrganizationId } = useSession()
  return <Issues key={activeOrganizationId} />
}

export default IssuesPage
