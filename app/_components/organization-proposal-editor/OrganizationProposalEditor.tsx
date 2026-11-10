"use client"

import { Plus, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import type { OrganizationProposal } from "@/app/_lib/creation-drafts/creation-drafts"

type Person = OrganizationProposal["people"][number]
type Project = OrganizationProposal["projects"][number]

type OrganizationProposalEditorProps = {
  proposal: OrganizationProposal
  onChange: (proposal: OrganizationProposal) => void
  /** Emails of the people to invite: none until the person ticks them. */
  invite: string[]
  onInviteChange: (emails: string[]) => void
  /** Whether a required field is missing and should show it. */
  showErrors: boolean
}

const SECTION_TITLE = "text-sm font-semibold text-fg"
const REMOVE_CLASSES = "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-fg/10 dark:hover:bg-white/10 hover:text-fg"

const replaceAt = <T,>(items: T[], index: number, item: T) => items.map((current, i) => (i === index ? item : current))
const removeAt = <T,>(items: T[], index: number) => items.filter((_, i) => i !== index)

/**
 * The organization being created, as the model proposed it and the person edits it: name and description,
 * departments, people (each invited only when ticked, and only with an email) and projects, going on or finished.
 */
export const OrganizationProposalEditor = ({ proposal, onChange, invite, onInviteChange, showErrors }: OrganizationProposalEditorProps) => {
  const t = useTranslations("organizationProposalEditor")
  const tRoles = useTranslations("common.roles")
  const departmentNames = proposal.departments.map(({ name }) => name).filter(Boolean)
  const roleOptions = (["ADMIN", "MEMBER"] as const).map((role) => ({ value: role, label: tRoles(role) }))
  // only people with an email can be invited
  const invitable = [...new Set(proposal.people.flatMap(({ email }) => (email ? [email] : [])))]
  const invitedCount = invitable.filter((email) => invite.includes(email)).length

  const setPerson = (index: number, person: Person) => {
    const previous = proposal.people[index]
    onChange({ ...proposal, people: replaceAt(proposal.people, index, person) })
    // an invite follows its email
    if (previous?.email && invite.includes(previous.email)) {
      onInviteChange(invite.filter((email) => email !== previous.email).concat(person.email ? [person.email] : []))
    }
  }
  const setProject = (index: number, project: Project) => onChange({ ...proposal, projects: replaceAt(proposal.projects, index, project) })
  const renameDepartment = (index: number, name: string) => {
    const previous = proposal.departments[index]?.name
    onChange({
      ...proposal,
      departments: replaceAt(proposal.departments, index, { ...proposal.departments[index], name, description: proposal.departments[index]?.description ?? "" }),
      // who's in it, and what it leads, follow the new name
      people: proposal.people.map((person) => ({ ...person, departments: person.departments.map((department) => (department === previous ? name : department)) })),
      projects: proposal.projects.map((project) => (project.leadDepartment === previous ? { ...project, leadDepartment: name } : project)),
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <Input
          id="organization-proposal-name"
          label={t("name")}
          required
          value={proposal.name ?? ""}
          onChange={(event) => onChange({ ...proposal, name: event.target.value })}
          error={showErrors && !proposal.name?.trim() && t("nameRequired")}
        />
        <Textarea
          id="organization-proposal-description"
          label={t("description")}
          value={proposal.description}
          maxLength={5000}
          onChange={(event) => onChange({ ...proposal, description: event.target.value })}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className={SECTION_TITLE}>{t("departments", { count: proposal.departments.length })}</h3>
        {proposal.departments.length === 0 && <p className="text-sm text-zinc-500">{t("noDepartments")}</p>}
        {proposal.departments.map((department, index) => (
          <div key={index} className="flex items-center gap-2">
            <Input
              id={`organization-proposal-department-${index}`}
              size="sm"
              aria-label={t("departmentName")}
              value={department.name}
              onChange={(event) => renameDepartment(index, event.target.value)}
            />
            <button type="button" aria-label={t("remove")} title={t("remove")} className={REMOVE_CLASSES}
              onClick={() => onChange({ ...proposal, departments: removeAt(proposal.departments, index) })}>
              <Trash2 aria-hidden size={15} />
            </button>
          </div>
        ))}
        <Button variant="ghost" size="sm" icon={Plus} className="self-start"
          onClick={() => onChange({ ...proposal, departments: [...proposal.departments, { name: "", description: "" }] })}>
          {t("addDepartment")}
        </Button>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className={SECTION_TITLE}>{t("people", { count: proposal.people.length })}</h3>
        <p className="text-xs text-zinc-500">{t("peopleHint")}</p>
        {invitable.length > 0 && (
          <Checkbox
            label={t("inviteAll", { selected: invitedCount, total: invitable.length })}
            checked={invitedCount === invitable.length}
            onChange={(event) => onInviteChange(event.target.checked ? invitable : [])}
          />
        )}
        {proposal.people.length === 0 && <p className="text-sm text-zinc-500">{t("noPeople")}</p>}
        {proposal.people.map((person, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-lg border border-fg/10 dark:border-white/10 p-3">
            <div className="flex items-center gap-2">
              <Checkbox
                aria-label={t("invite", { name: person.name || person.email || "" })}
                checked={!!person.email && invite.includes(person.email)}
                disabled={!person.email}
                onChange={(event) => person.email && onInviteChange(event.target.checked
                  ? [...invite, person.email]
                  : invite.filter((email) => email !== person.email))}
              />
              <Input id={`organization-proposal-person-name-${index}`} size="sm" aria-label={t("personName")} placeholder={t("personName")}
                value={person.name} onChange={(event) => setPerson(index, { ...person, name: event.target.value })} />
              <button type="button" aria-label={t("remove")} title={t("remove")} className={REMOVE_CLASSES}
                onClick={() => {
                  onChange({ ...proposal, people: removeAt(proposal.people, index) })
                  onInviteChange(invite.filter((email) => email !== person.email))
                }}>
                <Trash2 aria-hidden size={15} />
              </button>
            </div>
            <Input id={`organization-proposal-person-email-${index}`} size="sm" type="email" aria-label={t("email")} placeholder={t("emailPlaceholder")}
              value={person.email ?? ""} onChange={(event) => setPerson(index, { ...person, email: event.target.value.trim() || null })}
              caption={!person.email ? t("noEmail") : undefined} />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[8rem_1fr]">
              <Select id={`organization-proposal-person-role-${index}`} size="sm" options={roleOptions} value={person.role}
                onChange={(role) => setPerson(index, { ...person, role: role as Person["role"] })} />
              <MultiSelectSearchable
                id={`organization-proposal-person-departments-${index}`}
                options={departmentNames.map((name) => ({ value: name, label: name }))}
                values={person.departments}
                onChange={(departments) => setPerson(index, { ...person, departments })}
                placeholder={t("personDepartments")}
              />
            </div>
          </div>
        ))}
        <Button variant="ghost" size="sm" icon={Plus} className="self-start"
          onClick={() => onChange({ ...proposal, people: [...proposal.people, { name: "", email: null, role: "MEMBER", departments: [] }] })}>
          {t("addPerson")}
        </Button>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className={SECTION_TITLE}>{t("projects", { count: proposal.projects.length })}</h3>
        {proposal.projects.length === 0 && <p className="text-sm text-zinc-500">{t("noProjects")}</p>}
        {proposal.projects.map((project, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-lg border border-fg/10 dark:border-white/10 p-3">
            <div className="flex items-center gap-2">
              <Input id={`organization-proposal-project-name-${index}`} size="sm" aria-label={t("projectName")} placeholder={t("projectName")}
                value={project.name} onChange={(event) => setProject(index, { ...project, name: event.target.value })} />
              <button type="button" aria-label={t("remove")} title={t("remove")} className={REMOVE_CLASSES}
                onClick={() => onChange({ ...proposal, projects: removeAt(proposal.projects, index) })}>
                <Trash2 aria-hidden size={15} />
              </button>
            </div>
            <Select
              id={`organization-proposal-project-lead-${index}`}
              size="sm"
              placeholder={t("leadDepartment")}
              options={departmentNames.map((name) => ({ value: name, label: name }))}
              value={project.leadDepartment ?? undefined}
              onChange={(leadDepartment) => setProject(index, { ...project, leadDepartment })}
              caption={!project.leadDepartment ? t("noLead") : t("projectMembers", { count: project.members.length })}
            />
            <Checkbox
              label={t("projectCompleted")}
              checked={project.completed}
              onChange={(event) => setProject(index, { ...project, completed: event.target.checked })}
            />
          </div>
        ))}
      </section>
    </div>
  )
}
