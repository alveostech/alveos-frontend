import { AlvyFocusProvider } from "@/app/_components/alvy-launcher/alvy-focus"
import { AlvyLauncher } from "@/app/_components/alvy-launcher/AlvyLauncher"
import { ToastProvider } from "@/app/_components/toast/Toast"
import { AssistantProvider } from "@/app/_providers/assistant-provider"
import { PinnedViewsProvider } from "@/app/_providers/pinned-views-provider"
import { SavedViewsProvider } from "@/app/_providers/saved-views-provider"
import { SessionProvider } from "@/app/_providers/session-provider"
import { ThemeRoot } from "@/app/_providers/theme-provider"
import { getTheme } from "@/app/_lib/theme/server"
import { DashboardShortcuts } from "./_shortcuts/DashboardShortcuts"
import { Sidebar } from "./_sidebar/sidebar"

const DashboardLayout = async ({ children }: LayoutProps<"/dashboard">) => {
  const theme = await getTheme()

  return (
    <SessionProvider>
      <PinnedViewsProvider>
        <SavedViewsProvider>
          <AssistantProvider>
            <AlvyFocusProvider>
              <ThemeRoot initialTheme={theme} className="flex min-h-screen bg-page text-zinc-900 dark:text-zinc-50">
                {/* Inside the themed root, so the toasts follow the theme; above the pages, so they outlive them. */}
                <ToastProvider>
                  <Sidebar />
                  {children}
                  <AlvyLauncher />
                  <DashboardShortcuts />
                </ToastProvider>
              </ThemeRoot>
            </AlvyFocusProvider>
          </AssistantProvider>
        </SavedViewsProvider>
      </PinnedViewsProvider>
    </SessionProvider>
  )
}

export default DashboardLayout
