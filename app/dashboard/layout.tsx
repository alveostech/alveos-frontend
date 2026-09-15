import { OrganizationProvider } from "@/app/_providers/organization-provider"

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return <OrganizationProvider>{children}</OrganizationProvider>
}
