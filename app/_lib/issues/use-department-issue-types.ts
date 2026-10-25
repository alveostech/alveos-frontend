"use client"

import { useSyncExternalStore } from "react"
import { MOCK_BOARD_ISSUES } from "./department-board-mock"
import { CUSTOMER_REQUEST, INTERNAL_QUESTION } from "./mock-config"
import type { IssuePriority, IssueType, IssueTypeColor } from "./types"

export const ISSUE_TYPE_COLORS: IssueTypeColor[] = ["zinc", "red", "orange", "amber", "green", "cyan", "blue", "violet"]

export const CUSTOM_FIELD_KINDS = ["text", "singleSelect", "multiSelect", "date"] as const
export type CustomFieldKind = (typeof CUSTOM_FIELD_KINDS)[number]

/** Select fields pick from a list of options; the other kinds take free values. */
export const hasOptions = (kind: CustomFieldKind) => kind === "singleSelect" || kind === "multiSelect"

/** One choice of a select field. Archived options stay on the issues that have them. */
export type CustomFieldOption = {
  id: number
  name: string
  /** Issues with this option picked. */
  issueCount: number
  archived: boolean
}

/** A field the department's admins defined; each issue type picks which ones it uses. */
export type CustomField = {
  id: number
  name: string
  /** Never changes: a different kind needs a new field. */
  kind: CustomFieldKind
  /** Issues with a value in this field. */
  issueCount: number
  /** ISO date-time it was archived; null while active. Archived fields stay read-only on issues. */
  archivedAt: string | null
  /** In the order people see them; only select fields have any. */
  options: CustomFieldOption[]
}

/** How an issue type uses one of the department's fields. */
export type IssueTypeField = {
  fieldId: number
  used: boolean
  /** Only meaningful while `used`. */
  required: boolean
}

/** SLA targets in hours, per priority. */
export type SlaTargets = Record<IssuePriority, { firstResponse: number, resolution: number }>

/** An issue type as the department's settings edit it. */
export type IssueTypeConfig = IssueType & {
  /** Issues of this type have a customer: the public page creates them. One type per department at most. */
  requester: boolean
  publicReplies: boolean
  sla: boolean
  slaTargets: SlaTargets
  /** The department's active fields, in the order the type shows them. */
  fields: IssueTypeField[]
  /** Can't be picked for new issues; existing issues keep it. */
  archived: boolean
  issueCount: number
}

type DepartmentIssueSetup = {
  issueTypes: IssueTypeConfig[]
  fields: CustomField[]
}

// Mock fixtures until the API has issue type and custom field endpoints.
const MACHINE_MODEL: CustomField = {
  id: 1,
  name: "Machine model",
  kind: "singleSelect",
  issueCount: 14,
  archivedAt: null,
  options: [
    { id: 1, name: "X200", issueCount: 6, archived: false },
    { id: 2, name: "X200 Pro", issueCount: 3, archived: false },
    { id: 3, name: "S50", issueCount: 1, archived: false },
    { id: 4, name: "S50 Compact", issueCount: 0, archived: false },
    { id: 5, name: "X100", issueCount: 4, archived: true },
  ],
}
const SERIAL_NUMBER: CustomField = { id: 2, name: "Serial number", kind: "text", issueCount: 11, archivedAt: null, options: [] }
const INSTALLATION_DATE: CustomField = { id: 3, name: "Installation date", kind: "date", issueCount: 5, archivedAt: null, options: [] }
const AFFECTED_PARTS: CustomField = {
  id: 4,
  name: "Affected parts",
  kind: "multiSelect",
  issueCount: 0,
  archivedAt: null,
  options: [
    { id: 6, name: "Grinder", issueCount: 0, archived: false },
    { id: 7, name: "Pump", issueCount: 0, archived: false },
    { id: 8, name: "Boiler", issueCount: 0, archived: false },
  ],
}
const WARRANTY_CODE: CustomField = {
  id: 5,
  name: "Warranty code",
  kind: "text",
  issueCount: 31,
  archivedAt: "2026-08-02T09:00:00Z",
  options: [],
}

const DEFAULT_SLA_TARGETS: SlaTargets = {
  urgent: { firstResponse: 1, resolution: 4 },
  high: { firstResponse: 4, resolution: 24 },
  medium: { firstResponse: 8, resolution: 72 },
  low: { firstResponse: 24, resolution: 120 },
}

const unusedFields = (fields: CustomField[]): IssueTypeField[] =>
  fields
    .filter((field) => field.archivedAt === null)
    .map((field) => ({ fieldId: field.id, used: false, required: false }))

const issueCountOf = (typeId: number) => MOCK_BOARD_ISSUES.filter((issue) => issue.type.id === typeId).length

const initialSetup = (): DepartmentIssueSetup => {
  const fields = [MACHINE_MODEL, SERIAL_NUMBER, INSTALLATION_DATE, AFFECTED_PARTS, WARRANTY_CODE]
  return {
    fields,
    issueTypes: [
      {
        ...CUSTOMER_REQUEST,
        requester: true,
        publicReplies: true,
        sla: true,
        slaTargets: DEFAULT_SLA_TARGETS,
        fields: [
          { fieldId: MACHINE_MODEL.id, used: true, required: true },
          { fieldId: SERIAL_NUMBER.id, used: true, required: true },
          { fieldId: INSTALLATION_DATE.id, used: true, required: false },
          { fieldId: AFFECTED_PARTS.id, used: false, required: false },
        ],
        archived: false,
        issueCount: issueCountOf(CUSTOMER_REQUEST.id),
      },
      {
        ...INTERNAL_QUESTION,
        requester: false,
        publicReplies: false,
        sla: false,
        slaTargets: DEFAULT_SLA_TARGETS,
        fields: unusedFields(fields),
        archived: false,
        issueCount: issueCountOf(INTERNAL_QUESTION.id),
      },
    ],
  }
}

const setupByDepartment = new Map<number, DepartmentIssueSetup>()
const listeners = new Set<() => void>()
let nextId = 1000

const readSetup = (departmentId: number) => {
  let setup = setupByDepartment.get(departmentId)
  if (!setup) {
    setup = initialSetup()
    setupByDepartment.set(departmentId, setup)
  }
  return setup
}

const writeSetup = (departmentId: number, setup: DepartmentIssueSetup) => {
  setupByDepartment.set(departmentId, setup)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * A department's issue types (archived ones too) and custom fields, with the
 * edits its admins can make. Both live in one store: a field's changes show in
 * every type that uses it.
 */
export const useDepartmentIssueTypes = (departmentId: number) => {
  const setup = useSyncExternalStore(
    subscribe,
    () => readSetup(departmentId),
    () => readSetup(departmentId),
  )

  const update = (change: (current: DepartmentIssueSetup) => DepartmentIssueSetup) =>
    writeSetup(departmentId, change(readSetup(departmentId)))

  const updateTypes = (change: (issueTypes: IssueTypeConfig[]) => IssueTypeConfig[]) =>
    update((current) => ({ ...current, issueTypes: change(current.issueTypes) }))

  const updateField = (fieldId: number, change: (field: CustomField) => CustomField) =>
    update((current) => ({
      ...current,
      fields: current.fields.map((field) => (field.id === fieldId ? change(field) : field)),
    }))

  const updateOption = (fieldId: number, optionId: number, change: (option: CustomFieldOption) => CustomFieldOption) =>
    updateField(fieldId, (field) => ({
      ...field,
      options: field.options.map((option) => (option.id === optionId ? change(option) : option)),
    }))

  // Every type lists every active field: add or drop the field from all of them.
  const addFieldToTypes = (issueTypes: IssueTypeConfig[], fieldId: number) =>
    issueTypes.map((issueType) => ({
      ...issueType,
      fields: [...issueType.fields, { fieldId, used: false, required: false }],
    }))

  const removeFieldFromTypes = (issueTypes: IssueTypeConfig[], fieldId: number) =>
    issueTypes.map((issueType) => ({
      ...issueType,
      fields: issueType.fields.filter((config) => config.fieldId !== fieldId),
    }))

  return {
    issueTypes: setup.issueTypes,
    fields: setup.fields,

    /** Adds a type with everything off; returns its id. */
    addIssueType: (name: string) => {
      const id = nextId++
      update((current) => ({
        ...current,
        issueTypes: [
          ...current.issueTypes,
          {
            id,
            name,
            color: "zinc",
            requester: false,
            publicReplies: false,
            sla: false,
            slaTargets: DEFAULT_SLA_TARGETS,
            fields: unusedFields(current.fields),
            archived: false,
            issueCount: 0,
          },
        ],
      }))
      return id
    },
    saveIssueType: (issueType: IssueTypeConfig) =>
      updateTypes((issueTypes) => issueTypes.map((existing) => (existing.id === issueType.id ? issueType : existing))),
    setArchived: (id: number, archived: boolean) =>
      updateTypes((issueTypes) => issueTypes.map((existing) => (existing.id === id ? { ...existing, archived } : existing))),

    addField: (name: string, kind: CustomFieldKind) => {
      const id = nextId++
      update((current) => ({
        fields: [...current.fields, { id, name, kind, issueCount: 0, archivedAt: null, options: [] }],
        issueTypes: addFieldToTypes(current.issueTypes, id),
      }))
    },
    renameField: (id: number, name: string) => updateField(id, (field) => ({ ...field, name })),
    /** Archived fields leave every type; issues keep their value, read-only. */
    archiveField: (id: number) =>
      update((current) => ({
        fields: current.fields.map((field) => (field.id === id ? { ...field, archivedAt: new Date().toISOString() } : field)),
        issueTypes: removeFieldFromTypes(current.issueTypes, id),
      })),
    /** Restored fields come back to every type, unused. */
    restoreField: (id: number) =>
      update((current) => ({
        fields: current.fields.map((field) => (field.id === id ? { ...field, archivedAt: null } : field)),
        issueTypes: addFieldToTypes(current.issueTypes, id),
      })),
    /** Only for a field never filled in. */
    deleteField: (id: number) =>
      update((current) => ({
        fields: current.fields.filter((field) => field.id !== id),
        issueTypes: removeFieldFromTypes(current.issueTypes, id),
      })),

    addOption: (fieldId: number, name: string) =>
      updateField(fieldId, (field) => ({
        ...field,
        options: [...field.options, { id: nextId++, name, issueCount: 0, archived: false }],
      })),
    renameOption: (fieldId: number, optionId: number, name: string) =>
      updateOption(fieldId, optionId, (option) => ({ ...option, name })),
    setOptionArchived: (fieldId: number, optionId: number, archived: boolean) =>
      updateOption(fieldId, optionId, (option) => ({ ...option, archived })),
    /** Only for an option no issue has. */
    deleteOption: (fieldId: number, optionId: number) =>
      updateField(fieldId, (field) => ({ ...field, options: field.options.filter((option) => option.id !== optionId) })),
    /** Moves an option to `index` among the field's active options. */
    moveOption: (fieldId: number, optionId: number, index: number) =>
      updateField(fieldId, (field) => {
        const moving = field.options.find((option) => option.id === optionId)
        if (!moving) {
          return field
        }
        const active = field.options.filter((option) => !option.archived && option.id !== optionId)
        const archived = field.options.filter((option) => option.archived)
        return { ...field, options: [...active.slice(0, index), moving, ...active.slice(index), ...archived] }
      }),
  }
}
