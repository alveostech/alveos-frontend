"use client"

import { useParams } from "next/navigation"
import { ApprovalPage } from "./ApprovalPage"

const ApprovePage = () => {
  const { token } = useParams<{ token: string }>()
  return <ApprovalPage token={token} />
}

export default ApprovePage
