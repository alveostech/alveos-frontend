import type { ReactNode } from "react"
import { StandaloneHeader } from "@/app/_components/standalone-header/StandaloneHeader"
import { SessionProvider } from "@/app/_providers/session-provider"
import { ThemeRoot } from "@/app/_providers/theme-provider"
import { getTheme } from "@/app/_lib/theme/server"

// Full-page flows on organizations, outside the dashboard: no sidebar, only the logo and the user menu
const OrganizationsLayout = async ({ children }: { children: ReactNode }) => {
  const theme = await getTheme()

  return (
    <SessionProvider>
      <ThemeRoot initialTheme={theme} className="flex h-dvh flex-col bg-page text-zinc-900 dark:text-zinc-50">
        <StandaloneHeader />
        {children}
      </ThemeRoot>
    </SessionProvider>
  )
}

export default OrganizationsLayout
