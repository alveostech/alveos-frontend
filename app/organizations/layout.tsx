import type { ReactNode } from "react"
import { StandaloneHeader } from "@/app/_components/standalone-header/StandaloneHeader"
import { SessionProvider } from "@/app/_providers/session-provider"

// Full-page flows on organizations, outside the dashboard: no sidebar, only the logo and the user menu
const OrganizationsLayout = ({ children }: { children: ReactNode }) => (
  <SessionProvider>
    <div className="dashboard-theme flex h-dvh flex-col bg-black text-zinc-50">
      <StandaloneHeader />
      {children}
    </div>
  </SessionProvider>
)

export default OrganizationsLayout
