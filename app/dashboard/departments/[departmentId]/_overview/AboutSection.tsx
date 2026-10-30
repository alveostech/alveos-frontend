import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import { useDepartmentDescription } from "@/app/_lib/issues/use-department-description"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { slugify, useHost } from "@/app/_lib/public-page/address"
import { SideSection } from "./SideSection"

// One page of members — enough at MVP sizes.
const MEMBERS_PAGE_SIZE = 100
// Admins named in the row; the rest fold into a "+N" link to the Team tab.
const MAX_ADMIN_NAMES = 2

const MONTH_YEAR = { month: "short", year: "numeric" } as const

const PEOPLE_LINK_CLASSES = "hover:underline"

const PILL_CLASSES = "inline-flex items-center gap-1.5 rounded-md bg-black/[.04] px-2 py-0.5 text-xs text-zinc-700 dark:bg-white/[.07] dark:text-zinc-300"

const Row = ({ label, children }: { label: string, children: ReactNode }) => (
  <>
    <dt className="pt-0.5 text-zinc-500 dark:text-zinc-400">{label}</dt>
    <dd className="flex min-w-0 flex-wrap items-center gap-1.5 text-black dark:text-zinc-50">{children}</dd>
  </>
)

type AboutSectionProps = {
  departmentId: number
  departmentName: string
  organizationName: string
  /** ISO date-time the department was created. */
  createdAt: string
  /** The department's member count, from the layout (`null` while loading). */
  memberCount: number | null
  /** The department's Team tab, where the admins and the member count lead. */
  membersHref: string
}

/** What the department does, who runs it, its people, statuses and types, and its public page. */
export const AboutSection = ({
  departmentId,
  departmentName,
  organizationName,
  createdAt,
  memberCount,
  membersHref,
}: AboutSectionProps) => {
  const t = useTranslations("department.overview.about")
  const format = useFormatter()
  const host = useHost()
  const { description } = useDepartmentDescription(departmentId)
  const { statuses } = useDepartmentStatuses(departmentId)
  const { issueTypes } = useDepartmentIssueTypes(departmentId)
  const [adminNames, setAdminNames] = useState<string[] | null>(null)

  useEffect(() => {
    let cancelled = false

    // Only the admins row depends on it: on failure it's just left out.
    void client.departments
      .listDepartmentUsers({ handler: { targetDepartmentId: departmentId }, nItems: MEMBERS_PAGE_SIZE, sorter: "name" })
      .then(({ status, data }) => {
        if (!cancelled && status === 200) {
          setAdminNames(data.items.filter((member) => member.role === "ADMIN").map(({ name }) => name))
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [departmentId])

  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)
  const address = `${host}/${slugify(organizationName)}/${slugify(departmentName)}`

  return (
    <SideSection title={t("title")}>
      <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        {description || <span className="text-zinc-500 dark:text-zinc-400">{t("noDescription")}</span>}
      </p>
      <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-3 text-sm">
        {adminNames && (
          <Row label={t("admins")}>
            {adminNames.length === 0 ? (
              <span className="text-zinc-500 dark:text-zinc-400">{t("noAdmins")}</span>
            ) : adminNames.length <= MAX_ADMIN_NAMES ? (
              <Link href={membersHref} className={`truncate ${PEOPLE_LINK_CLASSES}`}>{format.list(adminNames)}</Link>
            ) : (
              // One link for the names and "+N": the hidden names show on hover.
              <Link
                href={membersHref}
                title={format.list(adminNames.slice(MAX_ADMIN_NAMES))}
                className={`truncate ${PEOPLE_LINK_CLASSES}`}
              >
                {t.rich("adminsMore", {
                  names: format.list(adminNames.slice(0, MAX_ADMIN_NAMES), { type: "unit" }),
                  count: adminNames.length - MAX_ADMIN_NAMES,
                  more: (chunks) => <span className="text-zinc-500 dark:text-zinc-400">{chunks}</span>,
                })}
              </Link>
            )}
          </Row>
        )}
        <Row label={t("members")}>
          <Link href={membersHref} className={PEOPLE_LINK_CLASSES}>
            {memberCount !== null
              ? t("membersSince", { count: memberCount, date: format.dateTime(new Date(createdAt), MONTH_YEAR) })
              : t("since", { date: format.dateTime(new Date(createdAt), MONTH_YEAR) })}
          </Link>
        </Row>
        <Row label={t("statuses")}>
          {statuses.map((status) => (
            <span key={status.id} className={PILL_CLASSES}>
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[status.kind]}`} />
              {status.name}
            </span>
          ))}
        </Row>
        <Row label={t("issueTypes")}>
          {activeTypes.length > 0
            ? activeTypes.map((issueType) => <span key={issueType.id} className={PILL_CLASSES}>{issueType.name}</span>)
            : <span className="text-zinc-500 dark:text-zinc-400">{t("noTypes")}</span>}
        </Row>
        <Row label={t("publicPage")}>
          {/* Protocol-relative: opens the page on the app's own scheme, in a new tab. */}
          <a
            href={`//${address}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`min-w-0 max-w-full hover:text-black hover:underline dark:hover:text-zinc-50 ${PILL_CLASSES}`}
          >
            <span className="truncate">{address}</span>
          </a>
        </Row>
      </dl>
    </SideSection>
  )
}
