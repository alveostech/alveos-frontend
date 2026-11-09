import { Building2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Select } from "@/app/_components/input/Select"

export type OrganizationSwitcherItem = {
  id: number
  name: string
  role: string
}

type OrganizationSwitcherProps = {
  id: string
  organizations: OrganizationSwitcherItem[]
  value: number | null
  onChange: (organizationId: number) => void
  collapsed?: boolean
  onCollapsedClick?: () => void
}

export const OrganizationSwitcher = ({
  id,
  organizations,
  value,
  onChange,
  collapsed = false,
  onCollapsedClick,
}: OrganizationSwitcherProps) => {
  const t = useTranslations("organizationSwitcher")
  const active = organizations.find((organization) => organization.id === value)

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onCollapsedClick}
        title={active?.name ?? t("noOrganization")}
        className="flex size-10 items-center justify-center rounded text-zinc-600 hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/10"
      >
        <Building2 className="size-5 shrink-0" />
      </button>
    )
  }

  if (!active) {
    return <p className="px-3 py-2 text-sm text-zinc-500">{t("noOrganization")}</p>
  }

  // Nothing to switch to: show the organization as plain text, no dropdown.
  if (organizations.length === 1) {
    return (
      <div className="flex h-9 items-center gap-2 px-3 text-sm">
        <Building2 className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
        <span className="truncate font-medium text-black dark:text-zinc-50">
          {active.name}
        </span>
      </div>
    )
  }

  return (
    <Select
      id={id}
      size="md"
      value={String(active.id)}
      onChange={(organizationId) => onChange(Number(organizationId))}
      options={organizations.map((organization) => ({
        value: String(organization.id),
        label: organization.name,
        subtitle: organization.role,
      }))}
    />
  )
}
