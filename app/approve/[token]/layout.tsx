import type { ReactNode } from "react"
import { SessionProvider } from "@/app/_providers/session-provider"

// The mock store is seeded per signed-in user, so the page needs the session.
// A real link carries its approver in the token and opens without signing in.
const ApproveLayout = ({ children }: { children: ReactNode }) => {
  return <SessionProvider>{children}</SessionProvider>
}

export default ApproveLayout
