import type { ReactNode } from "react"
import { Lock } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, AvatarStack } from "@/app/_components/avatar/Avatar"
import type { IssueDetail, IssueEdit, IssueEditOptions, IssueSlaDetail } from "@/app/_lib/issues/types"
import { AssigneeField, CustomField, DueField, FollowersPropertyField, LabelsField, PriorityField, ProjectField, StatusField } from "./IssuePropertyFields"

const MINUTE = 60 * 1000

const LABEL_CLASSES = "text-xs text-zinc-500 dark:text-zinc-400"

type PropertyProps = {
  label: ReactNode
  /** The id of the control in `children`, which the label then names. */
  htmlFor?: string
  children: ReactNode
}

/** A label and its value side by side, in the properties panel. */
const Property = ({ label, htmlFor, children }: PropertyProps) => (
  <div className="grid min-h-8 grid-cols-[7rem_minmax(0,1fr)] items-center gap-2 text-sm">
    <dt className={LABEL_CLASSES}>{htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}</dt>
    <dd className="flex min-w-0 flex-wrap items-center gap-1.5 text-black dark:text-zinc-50">{children}</dd>
  </div>
)

/** A titled group of properties; every group after the first starts with a divider. */
const PropertyGroup = ({ title, children }: { title: string, children: ReactNode }) => (
  <section className="flex flex-col gap-0.5 border-t border-black/8 pt-3 first:border-0 first:pt-0 dark:border-white/[.145]">
    <h3 className="pb-1 text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">{title}</h3>
    <dl className="flex flex-col gap-0.5">{children}</dl>
  </section>
)

/** Who the issue is for: read-only, it's set when the issue is opened. */
const Requester = ({ issue }: { issue: IssueDetail }) => (
  <span className="flex items-center gap-1.5 px-2">
    <Avatar name={issue.requester.name} decorative />
    {issue.requester.name}
  </span>
)

/** A custom field's name, with a star when it's required. */
const FieldLabel = ({ name, required }: { name: string, required: boolean }) => {
  const t = useTranslations("issueDetail.properties")
  return (
    <>
      {name}
      {required && (
        <span className="text-red-700 dark:text-red-400" aria-label={t("required")}>
          {" *"}
        </span>
      )}
    </>
  )
}

const useDuration = () => {
  const t = useTranslations("sla")
  return (minutes: number) =>
    minutes < 60 ? t("minutes", { count: Math.max(1, Math.round(minutes)) }) : t("hours", { count: Math.round(minutes / 60) })
}

/** A target met (green) or missed (red), with the time it took. */
const MetOrLate = ({ minutes, targetMinutes }: { minutes: number, targetMinutes: number }) => {
  const t = useTranslations("issueDetail.properties.sla")
  const duration = useDuration()
  const values = { duration: duration(minutes), target: duration(targetMinutes) }
  return minutes <= targetMinutes
    ? <span className="text-green-700 dark:text-green-400">{t("met", values)}</span>
    : <span className="font-medium text-red-700 dark:text-red-400">{t("late", values)}</span>
}

/** First response and resolution against their targets, with how much of the resolution time is used. */
const SlaProperties = ({ sla, now }: { sla: IssueSlaDetail, now: number }) => {
  const t = useTranslations("issueDetail.properties.sla")
  const duration = useDuration()
  const { firstResponse, resolution } = sla
  const leftMinutes = (new Date(resolution.dueAt).getTime() - now) / MINUTE
  const used = Math.min(1, Math.max(0, 1 - leftMinutes / resolution.targetMinutes))

  return (
    <>
      <Property label={t("firstResponse")}>
        {firstResponse.metInMinutes === null
          ? t("target", { target: duration(firstResponse.targetMinutes) })
          : <MetOrLate minutes={firstResponse.metInMinutes} targetMinutes={firstResponse.targetMinutes} />}
      </Property>
      <Property label={t("resolution")}>
        {resolution.resolvedInMinutes !== null ? (
          <MetOrLate minutes={resolution.resolvedInMinutes} targetMinutes={resolution.targetMinutes} />
        ) : leftMinutes > 0 ? (
          <span className="text-amber-700 dark:text-amber-400">
            {t("left", { left: duration(leftMinutes), target: duration(resolution.targetMinutes) })}
          </span>
        ) : (
          <span className="font-medium text-red-700 dark:text-red-400">{t("breached")}</span>
        )}
      </Property>
      {resolution.resolvedInMinutes === null && (
        <div className="my-1 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10" aria-hidden>
          <div
            className={`h-full rounded-full ${leftMinutes > 0 ? "bg-yellow-500" : "bg-red-600"}`}
            style={{ width: `${used * 100}%` }}
          />
        </div>
      )}
      {sla.pausedMinutes > 0 && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("paused", { duration: duration(sla.pausedMinutes) })}</p>
      )}
    </>
  )
}

type IssuePropertiesProps = {
  issue: IssueDetail
  /** What the editable properties can be set to. */
  options: IssueEditOptions
  onEdit: (edit: IssueEdit) => void
  /** ms since the epoch, for the SLA. */
  now: number
}

/**
 * The side panel of an issue's page: its details and its type's fields, edited
 * in place, then its SLA and who can see it. The home department and the
 * requester are read-only.
 */
export const IssueProperties = ({ issue, options, onEdit, now }: IssuePropertiesProps) => {
  const t = useTranslations("issueDetail.properties")
  const tPriority = useTranslations("issuePriority")
  const tFollowers = useTranslations("followersField")
  const { projectMembers, sharedWith } = issue.visibility
  const fieldProps = { issue, options, onEdit }

  return (
    <aside
      aria-label={t("label")}
      data-panel
      className="flex flex-col gap-3 rounded-xl border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-black"
    >
      <PropertyGroup title={t("groups.details")}>
        <Property label={t("status")} htmlFor="issue-property-status">
          <StatusField id="issue-property-status" {...fieldProps} />
        </Property>
        <Property label={t("priority")} htmlFor="issue-property-priority">
          <PriorityField id="issue-property-priority" {...fieldProps} />
        </Property>
        <Property label={t("assignee")} htmlFor="issue-property-assignee">
          <AssigneeField id="issue-property-assignee" {...fieldProps} />
        </Property>
        <Property label={t("requester")}>
          <Requester issue={issue} />
        </Property>
        <Property label={t("due")} htmlFor="issue-property-due">
          <DueField id="issue-property-due" {...fieldProps} />
        </Property>
        <Property label={t("project")} htmlFor="issue-property-project">
          <ProjectField id="issue-property-project" issue={issue} onEdit={onEdit} />
        </Property>
        <Property label={t("department")}>
          <span className="flex items-center gap-1.5 px-2 text-zinc-600 dark:text-zinc-300">
            <Lock role="img" aria-label={t("fixed")} className="size-3.5 shrink-0" />
            {t("homeDepartment", { department: issue.department.name })}
          </span>
        </Property>
        <Property label={tFollowers("label")}>
          <FollowersPropertyField key={issue.id} id="issue-property-followers" issue={issue} />
        </Property>
        <Property label={t("labels")} htmlFor="issue-property-labels">
          <div className="w-full">
            <LabelsField id="issue-property-labels" {...fieldProps} />
          </div>
        </Property>
      </PropertyGroup>

      {issue.fields.length > 0 && (
        <PropertyGroup title={t("groups.fields", { type: issue.type.name })}>
          {issue.fields.map((field) => (
            <Property
              key={field.id}
              label={<FieldLabel name={field.name} required={field.required} />}
              htmlFor={`issue-property-field-${field.id}`}
            >
              <div className="w-full">
                <CustomField id={`issue-property-field-${field.id}`} field={field} onEdit={onEdit} />
              </div>
            </Property>
          ))}
        </PropertyGroup>
      )}

      {issue.slaDetail && (
        <PropertyGroup title={t("groups.sla", { priority: tPriority(`values.${issue.priority}`) })}>
          <SlaProperties sla={issue.slaDetail} now={now} />
        </PropertyGroup>
      )}

      <PropertyGroup title={t("groups.access")}>
        {issue.project && projectMembers > 0 && (
          <Property label={t("project")}>{t("projectMembers", { count: projectMembers, project: issue.project.name })}</Property>
        )}
        {sharedWith.length > 0 && (
          <Property label={t("sharedWith")}>
            <AvatarStack names={sharedWith.map((person) => person.name)} />
            {t("people", { count: sharedWith.length })}
          </Property>
        )}
        <Property label={t("always")}>
          <span className="text-zinc-600 dark:text-zinc-300">{t("admins", { department: issue.department.name })}</span>
        </Property>
        {issue.requester.customer && (
          <Property label={t("customer")}>
            <span className="text-zinc-600 dark:text-zinc-300">{t("repliesOnly")}</span>
          </Property>
        )}
      </PropertyGroup>
    </aside>
  )
}

/** The summary's fields after the fixed four: the type's first two. */
const SUMMARY_FIELDS = 2

/**
 * The handful of properties the issue drawer shows, two per row and edited in
 * place: status, assignee, requester (read-only), due date and the type's first fields.
 */
export const IssuePropertySummary = ({ issue, options, onEdit }: Omit<IssuePropertiesProps, "now">) => {
  const t = useTranslations("issueDetail.properties")
  const fieldProps = { issue, options, onEdit }
  const idOf = (key: string) => `issue-drawer-property-${key}`

  const items: { key: string, label: ReactNode, editable: boolean, value: ReactNode }[] = [
    { key: "status", label: t("status"), editable: true, value: <StatusField id={idOf("status")} {...fieldProps} /> },
    { key: "assignee", label: t("assignee"), editable: true, value: <AssigneeField id={idOf("assignee")} {...fieldProps} /> },
    { key: "requester", label: t("requester"), editable: false, value: <Requester issue={issue} /> },
    { key: "due", label: t("due"), editable: true, value: <DueField id={idOf("due")} {...fieldProps} /> },
    ...issue.fields.slice(0, SUMMARY_FIELDS).map((field) => ({
      key: `field-${field.id}`,
      label: <FieldLabel name={field.name} required={field.required} />,
      editable: true,
      value: <CustomField id={idOf(`field-${field.id}`)} field={field} onEdit={onEdit} />,
    })),
  ]

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
      {items.map((item) => (
        <div key={item.key} className="flex min-w-0 flex-col gap-0.5 text-sm">
          {/* Lines up with the inline fields' text, which sits inside their padding. */}
          <dt className={`px-2 ${LABEL_CLASSES}`}>{item.editable ? <label htmlFor={idOf(item.key)}>{item.label}</label> : item.label}</dt>
          <dd className="min-w-0 text-black dark:text-zinc-50">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
