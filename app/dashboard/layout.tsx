import { SessionProvider } from "@/app/_providers/session-provider"
import { Sidebar } from "./_sidebar/sidebar"

const DashboardLayout = ({ children }: LayoutProps<"/dashboard">) => {
  return (
    <SessionProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        {children}
      </div>
    </SessionProvider>
  )
}

export default DashboardLayout
