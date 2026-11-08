import { AlvyFocusProvider } from "@/app/_components/alvy-launcher/alvy-focus"
import { AlvyLauncher } from "@/app/_components/alvy-launcher/AlvyLauncher"
import { AssistantProvider } from "@/app/_providers/assistant-provider"
import { PinnedViewsProvider } from "@/app/_providers/pinned-views-provider"
import { SavedViewsProvider } from "@/app/_providers/saved-views-provider"
import { SessionProvider } from "@/app/_providers/session-provider"
import { Sidebar } from "./_sidebar/sidebar"

const DashboardLayout = ({ children }: LayoutProps<"/dashboard">) => {
  return (
    <SessionProvider>
      <PinnedViewsProvider>
        <SavedViewsProvider>
          <AssistantProvider>
            <AlvyFocusProvider>
              <div className="dashboard-theme flex min-h-screen bg-black text-zinc-50">
                <Sidebar />
                {children}
                <AlvyLauncher />
              </div>
            </AlvyFocusProvider>
          </AssistantProvider>
        </SavedViewsProvider>
      </PinnedViewsProvider>
    </SessionProvider>
  )
}

export default DashboardLayout
