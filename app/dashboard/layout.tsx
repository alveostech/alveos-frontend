import { PinnedViewsProvider } from "@/app/_providers/pinned-views-provider"
import { SavedViewsProvider } from "@/app/_providers/saved-views-provider"
import { SessionProvider } from "@/app/_providers/session-provider"
import { Sidebar } from "./_sidebar/sidebar"

const DashboardLayout = ({ children }: LayoutProps<"/dashboard">) => {
  return (
    <SessionProvider>
      <PinnedViewsProvider>
        <SavedViewsProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            {children}
          </div>
        </SavedViewsProvider>
      </PinnedViewsProvider>
    </SessionProvider>
  )
}

export default DashboardLayout
