"use client"

import { useCallback, useState, type FormEvent } from "react"
import { Lock, Users, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Chip } from "@/app/_components/chip/Chip"
import { Modal } from "@/app/_components/dialog/Modal"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { Menu } from "@/app/_components/menu/Menu"
import type { DepartmentWithAdmins } from "@/app/_hooks/use-organization-departments"
import type { OrganizationPerson } from "@/app/_hooks/use-organization-people"
import { notifyProjectsChanged } from "@/app/_lib/issues/project-events"
import { PROJECT_ROLES, type ProjectRole } from "@/app/_lib/issues/types"
import type { ProjectProposal } from "@/app/_lib/creation-drafts/creation-drafts"
import client from "@/sdk/client"
import { ProjectFromFiles } from "./ProjectFromFiles"

const FORM_ID = "project-create-form"

type ProjectMember = { id: number, role: ProjectRole }

/** A department added as a whole: the people in it today get the role, one by one. */
type ProjectDepartment = { id: number, role: ProjectRole }

/** Today as a local YYYY-MM-DD date. */
const todayKey = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

type ProjectCreateModalProps = {
  open: boolean
  onClose: () => void
  /** The organization's departments: the lead is picked among them, and its admins become the project's.
   * Loaded by the parent before the modal opens. */
  departments: DepartmentWithAdmins[]
  /** The organization's members, offered as project members. Loaded by the parent before the modal opens. */
  people: OrganizationPerson[]
  /** The person creating the project: added as an admin, like any member they can change it. */
  currentUserId: number | null
  /** The project was created: the parent reloads its list. */
  onCreated: () => void
}

/**
 * Creates a project: name, lead department (fixed once created), dates and members with a
 * role each. The lead department's admins are always the project's admins, locked in the list; a
 * project needs at least one admin. It can also start from files: the model fills the form from them and a
 * conversation, and the files and a summary go to the project's knowledge space once it's created.
 */
export const ProjectCreateModal = ({ open, onClose, departments, people, currentUserId, onCreated }: ProjectCreateModalProps) => {
  const t = useTranslations("projectCreateModal")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [leadId, setLeadId] = useState<string | undefined>(undefined)
  const [start, setStart] = useState(todayKey)
  const [end, setEnd] = useState("")
  const [members, setMembers] = useState<ProjectMember[]>([])
  const [addedDepartments, setAddedDepartments] = useState<ProjectDepartment[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // a new conversation each opening: the chat is keyed by it, so it starts a new draft
  const [filesSession, setFilesSession] = useState(0)
  const [draftId, setDraftId] = useState<number | null>(null)
  // whether the person has edited the form: from then on Alvy's draft follows it
  const [edited, setEdited] = useState(false)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName("")
      setDescription("")
      setLeadId(undefined)
      setStart(todayKey())
      setEnd("")
      setMembers(people.some(({ id }) => id === currentUserId) && currentUserId !== null ? [{ id: currentUserId, role: "ADMIN" }] : [])
      setAddedDepartments([])
      setShowErrors(false)
      setSaveFailed(false)
      setFilesSession((current) => current + 1)
      setDraftId(null)
      setEdited(false)
    }
  }

  /** A setter of the form for the person's own edits: marks the form as theirs, for Alvy to start from. */
  const byPerson = <T,>(set: (value: T) => void) => (value: T) => {
    setEdited(true)
    set(value)
  }

  // the draft belongs to a department the person is an admin of (any, for an organization admin)
  const draftDepartmentId = (departments.find(({ admins }) => admins.some(({ id }) => id === currentUserId)) ?? departments[0])?.id
  // Alvy beside the form needs a department for its draft
  const withAlvy = draftDepartmentId !== undefined

  /** Fills the form with what Alvy changed since its previous proposal: the person's other edits stay. */
  const applyProposal = useCallback((proposal: ProjectProposal, previous: ProjectProposal | null) => {
    const changed = (key: keyof ProjectProposal) => previous === null || JSON.stringify(previous[key]) !== JSON.stringify(proposal[key])
    if (changed("name") && proposal.name) {
      setName(proposal.name)
    }
    if (changed("description") && proposal.description) {
      setDescription(proposal.description)
    }
    if (changed("leadDepartmentId") && proposal.leadDepartmentId !== null && departments.some(({ id }) => id === proposal.leadDepartmentId)) {
      setLeadId(String(proposal.leadDepartmentId))
    }
    if (changed("startDate") && proposal.startDate) {
      setStart(proposal.startDate)
    }
    if (changed("endDate")) {
      setEnd(proposal.endDate ?? "")
    }
    if (changed("members")) {
      setMembers((current) => [
        ...current.filter(({ id }) => !proposal.members.some(({ userId }) => userId === id)),
        ...proposal.members.map(({ userId, role }) => ({ id: userId, role })),
      ])
    }
  }, [departments])

  /** Closing without creating throws the draft away, with its files. */
  const close = () => {
    if (draftId !== null) {
      void client.creationDrafts.discardCreationDraft({ draftId }).catch(() => undefined)
    }
    onClose()
  }

  const leadDepartment = departments.find(({ id }) => String(id) === leadId)
  const leadAdmins = leadDepartment?.admins ?? []
  const isLeadAdmin = (id: number) => leadAdmins.some((admin) => admin.id === id)

  const editMembers = byPerson(setMembers)

  const addMembers = (ids: number[]) =>
    editMembers((current) => [
      ...current,
      ...ids.filter((id) => !current.some((member) => member.id === id)).map((id) => ({ id, role: "MEMBER" as const })),
    ])

  const setRole = (id: number, role: ProjectRole) =>
    editMembers((current) => current.map((member) => (member.id === id ? { ...member, role } : member)))

  const removeMember = (id: number) => editMembers((current) => current.filter((member) => member.id !== id))

  // The form as a proposal, once the person has edited it: Alvy's draft follows it.
  const formProposal: ProjectProposal | null = edited
    ? {
      name: name.trim() || null,
      description: description.trim(),
      leadDepartmentId: leadId === undefined ? null : Number(leadId),
      startDate: start || null,
      endDate: end || null,
      members: members.map(({ id, role }) => ({ userId: id, role })),
    }
    : null

  const addDepartment = (id: number) =>
    setAddedDepartments((current) => (current.some((department) => department.id === id) ? current : [...current, { id, role: "MEMBER" }]))

  const setDepartmentRole = (id: number, role: ProjectRole) =>
    setAddedDepartments((current) => current.map((department) => (department.id === id ? { ...department, role } : department)))

  const removeDepartment = (id: number) => setAddedDepartments((current) => current.filter((department) => department.id !== id))

  // The lead department's admins, shown first and locked; also left out of the rows picked one by one.
  const leadAdminRows = leadAdmins.map((admin) => ({ ...admin, person: people.find(({ id }) => id === admin.id) }))

  const memberRows = members.flatMap((member) => {
    const person = people.find(({ id }) => id === member.id)
    return person && !isLeadAdmin(member.id) ? [{ ...member, person }] : []
  })

  const departmentRows = addedDepartments.flatMap((added) => {
    const department = departments.find(({ id }) => id === added.id)
    return department
      ? [{ ...added, department, size: people.filter(({ departments: own }) => own.some(({ id }) => id === added.id)).length }]
      : []
  })

  const adminCount =
    leadAdminRows.length
    + memberRows.filter(({ role }) => role === "ADMIN").length
    + departmentRows.filter(({ role, size }) => role === "ADMIN" && size > 0).length

  const nameError = name.trim() === "" ? t("nameRequired") : null
  const leadError = leadId === undefined ? t("leadRequired") : null
  const endError = end !== "" && end < start ? t("endBeforeStart") : null
  const adminError = adminCount === 0 ? t("adminRequired") : null

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError || leadError || endError || adminError || !leadDepartment) {
      setShowErrors(true)
      return
    }
    // Someone picked by name keeps that role over the one of their department.
    const roles = new Map<number, ProjectRole>()
    for (const { id, role, size } of departmentRows) {
      if (size > 0) {
        people.filter(({ departments: own }) => own.some((department) => department.id === id)).forEach((person) => roles.set(person.id, role))
      }
    }
    memberRows.forEach(({ id, role }) => roles.set(id, role))

    setSaving(true)
    setSaveFailed(false)
    const project = {
      name: name.trim(),
      description: description.trim(),
      startDate: start,
      endDate: end || null,
      members: [...roles].map(([userId, role]) => ({ userId, role })),
    }
    // from files: confirming the draft also puts its files and a summary in the project's knowledge space
    const created = await (draftId !== null
      ? client.creationDrafts.confirmProjectDraft({ draftId, proposal: { ...project, leadDepartmentId: leadDepartment.id } })
      : client.projects.createProject({ handler: { targetDepartmentId: leadDepartment.id }, ...project })
    ).catch(() => null)
    setSaving(false)
    if (created?.status !== 200) {
      setSaveFailed(true)
      return
    }
    setDraftId(null)
    notifyProjectsChanged()
    onCreated()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      // with Alvy beside the form, nearly the whole screen, each side scrolling on its own
      size={withAlvy ? "full" : "lg"}
      title={t("title")}
      splitBody={withAlvy}
      footer={
        <>
          <span className="mr-auto self-center text-xs text-zinc-500 dark:text-zinc-400">{t("startsEmpty")}</span>
          {saveFailed && <span className="self-center text-sm text-red-600 dark:text-red-400">{t("saveError")}</span>}
          <Button variant="secondary" onClick={close}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            {t("create")}
          </Button>
        </>
      }
    >
      {/* side by side on wide screens, each scrolling on its own; one under the other, scrolling together, below */}
      <div className={withAlvy ? "grid h-full min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,40rem)] lg:overflow-hidden" : ""}>
        {withAlvy && (
          <section aria-label={t("fromFiles.label")} className="min-h-[36rem] border-black/8 lg:min-h-0 lg:border-r dark:border-white/[.145]">
            <ProjectFromFiles key={filesSession} departmentId={draftDepartmentId} onDraft={setDraftId} onProposal={applyProposal} formProposal={formProposal} />
          </section>
        )}
        <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className={`flex min-h-0 flex-col gap-5 ${withAlvy ? "px-6 py-5 lg:overflow-y-auto" : ""}`}>
          <Input
            id="project-create-name"
            label={t("name")}
            required
            value={name}
            onChange={(event) => byPerson(setName)(event.target.value)}
            error={showErrors && nameError}
            autoComplete="off"
          />

          <Textarea
            id="project-create-description"
            label={t("descriptionOptional")}
            value={description}
            onChange={(event) => byPerson(setDescription)(event.target.value)}
            rows={3}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              id="project-create-lead"
              label={t("leadDepartment")}
              placeholder={t("leadPlaceholder")}
              options={departments.map(({ id, name: departmentName }) => ({ value: String(id), label: departmentName }))}
              value={leadId}
              onChange={byPerson(setLeadId)}
              error={showErrors && leadError}
            />
            <DateInput id="project-create-start" label={t("start")} value={start} onChange={byPerson(setStart)} />
            <DateInput
              id="project-create-end"
              label={t("endOptional")}
              value={end}
              min={start}
              onChange={byPerson(setEnd)}
              error={showErrors && endError}
            />
          </div>
          <p className="-mt-3 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Lock aria-hidden size={12} />
            {t("leadLocked")}
          </p>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-black dark:text-zinc-50">{t("members")}</p>
            <div className="flex items-start gap-2">
              <div className="flex-1">
                {/* each pick is added to the list below, so the field itself stays empty */}
                <MultiSelectSearchable
                  id="project-create-people"
                  placeholder={t("addPeople")}
                  options={people
                    .filter(({ id }) => !isLeadAdmin(id) && !members.some((member) => member.id === id))
                    .map(({ id, name: personName, email }) => ({ value: String(id), label: personName, subtitle: email }))}
                  values={[]}
                  onChange={(values) => addMembers(values.map(Number))}
                />
              </div>
              <Menu
                id="project-create-add-department"
                align="end"
                items={departments.map((department) => ({
                  id: String(department.id),
                  label: department.name,
                  disabled: addedDepartments.some(({ id }) => id === department.id),
                  onSelect: () => addDepartment(department.id),
                }))}
                trigger={{ variant: "secondary", icon: Users, children: t("addDepartment") }}
              />
            </div>

            <ul className="flex flex-col gap-2">
              {leadAdminRows.map(({ id, name: adminName, person }) => (
                <li
                  key={`lead-admin-${id}`}
                  className="flex items-center gap-2 rounded-lg bg-black/[.03] px-3 py-2 dark:bg-white/[.04]"
                >
                  <Avatar name={adminName} color={person?.avatarColor} size="md" decorative />
                  <span className="text-sm font-medium text-black dark:text-zinc-50">{adminName}</span>
                  {id === currentUserId && <span className="text-xs text-zinc-500">{t("you")}</span>}
                  <Chip>{t("leadAdmin", { department: leadDepartment?.name ?? "" })}</Chip>
                  <div className="ml-auto w-28">
                    <Select
                      id={`project-create-lead-admin-${id}`}
                      size="sm"
                      disabled
                      value="ADMIN"
                      options={PROJECT_ROLES.map((value) => ({ value, label: t(`roles.${value}.name`) }))}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    square
                    icon={X}
                    disabled
                    aria-label={t("removeMember", { name: adminName })}
                  />
                </li>
              ))}
              {departmentRows.map(({ id, role, department, size }) => (
                <li
                  key={`department-${id}`}
                  className="flex items-center gap-2 rounded-lg bg-black/[.03] px-3 py-2 dark:bg-white/[.04]"
                >
                  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    <Users size={14} />
                  </span>
                  <span className="text-sm font-medium text-black dark:text-zinc-50">{department.name}</span>
                  <span className="text-xs text-zinc-500">{t("wholeDepartment", { count: size })}</span>
                  <div className="ml-auto w-28">
                    <Select
                      id={`project-create-department-role-${id}`}
                      size="sm"
                      value={role}
                      onChange={(value) => setDepartmentRole(id, value as ProjectRole)}
                      options={PROJECT_ROLES.map((value) => ({ value, label: t(`roles.${value}.name`) }))}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    square
                    icon={X}
                    aria-label={t("removeMember", { name: department.name })}
                    onClick={() => removeDepartment(id)}
                  />
                </li>
              ))}
              {memberRows.map(({ id, role, person }) => (
                <li
                  key={id}
                  className="flex items-center gap-2 rounded-lg bg-black/[.03] px-3 py-2 dark:bg-white/[.04]"
                >
                  <Avatar name={person.name} color={person.avatarColor} size="md" decorative />
                  <span className="text-sm font-medium text-black dark:text-zinc-50">{person.name}</span>
                  {id === currentUserId && <span className="text-xs text-zinc-500">{t("you")}</span>}
                  {person.departments[0] && <Chip>{person.departments[0].name}</Chip>}
                  <div className="ml-auto w-28">
                    <Select
                      id={`project-create-role-${id}`}
                      size="sm"
                      value={role}
                      onChange={(value) => setRole(id, value as ProjectRole)}
                      options={PROJECT_ROLES.map((value) => ({ value, label: t(`roles.${value}.name`) }))}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    square
                    icon={X}
                    aria-label={t("removeMember", { name: person.name })}
                    onClick={() => removeMember(id)}
                  />
                </li>
              ))}
            </ul>
            {showErrors && adminError && <p className="text-xs text-red-600 dark:text-red-400">{adminError}</p>}
          </div>

          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PROJECT_ROLES.map((value) => (
              <div key={value} className="rounded-lg bg-black/[.03] px-3 py-2 dark:bg-white/[.04]">
                <dt className="text-sm font-semibold text-black dark:text-zinc-50">{t(`roles.${value}.name`)}</dt>
                <dd className="text-xs text-zinc-500 dark:text-zinc-400">{t(`roles.${value}.description`)}</dd>
              </div>
            ))}
          </dl>

          <Callout tone="accent">{t("visibility")}</Callout>
        </form>
      </div>
    </Modal>
  )
}
