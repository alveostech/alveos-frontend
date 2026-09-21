import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { OrganizationSwitcher } from "./organization-switcher"
import { LogoutButton } from "./logout-button"

export default function Page() {
  return (
    <DashboardPage
      title="Dashboard"
      headerActions={
        <>
          <OrganizationSwitcher />
          <LogoutButton />
        </>
      }
    >
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-zinc-500">Nothing here yet.</p>
      </div>
    </DashboardPage>
  )
}
