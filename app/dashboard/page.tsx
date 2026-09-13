import { OrganizationSwitcher } from "./organization-switcher";
import { LogoutButton } from "./logout-button";

export default function DashboardPage() {
  return (
    <div className="flex flex-col flex-1 bg-zinc-50 font-sans dark:bg-black">
      <header className="flex items-center justify-between border-b border-black/[.08] px-8 py-4 dark:border-white/[.145]">
        <h1 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
          Dashboard
        </h1>
        <div className="flex items-center gap-3">
          <OrganizationSwitcher />
          <LogoutButton />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-zinc-500">Nothing here yet.</p>
      </main>
    </div>
  );
}
