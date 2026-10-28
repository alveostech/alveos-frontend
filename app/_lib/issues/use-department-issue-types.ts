"use client"

import { useEffect, useSyncExternalStore } from "react"
import client from "@/sdk/client"
import type { IssueTypeSchema } from "@/sdk/api"
import { ISSUE_PRIORITIES, type IssuePriority, type IssueType, type IssueTypeColor } from "./types"

export const ISSUE_TYPE_COLORS: IssueTypeColor[] = ["ZINC", "RED", "ORANGE", "AMBER", "GREEN", "CYAN", "BLUE", "VIOLET"]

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

// Mock fixtures until the API has custom field endpoints.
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

const MOCK_FIELDS = [MACHINE_MODEL, SERIAL_NUMBER, INSTALLATION_DATE, AFFECTED_PARTS, WARRANTY_CODE]

const unusedFields = (fields: CustomField[]): IssueTypeField[] =>
  fields
    .filter((field) => field.archivedAt === null)
    .map((field) => ({ fieldId: field.id, used: false, required: false }))

type Entry = {
  /** From the API; `null` while loading or after an error. */
  issueTypes: IssueTypeConfig[] | null
  error: boolean
  /** Mock, kept in memory: the API has no custom fields yet. */
  fields: CustomField[]
}

// Shared by every component that reads a department's types or fields, so an edit on one shows
// on the others; a field's changes show in every type that uses it.
const entries = new Map<number, Entry>()
const listeners = new Set<() => void>()
let nextId = 1000

const LOADING: Entry = { issueTypes: null, error: false, fields: MOCK_FIELDS }

const read = (departmentId: number) => entries.get(departmentId) ?? LOADING

const write = (departmentId: number, change: (current: Entry) => Entry) => {
  entries.set(departmentId, change(read(departmentId)))
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const toSlaTargets = (targets: IssueTypeSchema["slaTargets"]): SlaTargets =>
  Object.fromEntries(ISSUE_PRIORITIES.map((priority) => [
    priority,
    { firstResponse: targets[priority].firstResponseHours, resolution: targets[priority].resolutionHours },
  ])) as SlaTargets

const fromSlaTargets = (targets: SlaTargets): IssueTypeSchema["slaTargets"] =>
  Object.fromEntries(ISSUE_PRIORITIES.map((priority) => [
    priority,
    { firstResponseHours: targets[priority].firstResponse, resolutionHours: targets[priority].resolution },
  ])) as IssueTypeSchema["slaTargets"]

/** An API type as the settings edit it; `fields` keeps the local field setup the type already had. */
const toConfig = (issueType: IssueTypeSchema, fields: IssueTypeField[]): IssueTypeConfig => ({
  id: issueType.id,
  name: issueType.name,
  color: issueType.color,
  requester: issueType.hasRequester,
  publicReplies: issueType.publicReplies,
  sla: issueType.slaEnabled,
  slaTargets: toSlaTargets(issueType.slaTargets),
  fields,
  archived: issueType.archived,
  // TODO(phase 2): the API has no issues yet, so no type is in use
  issueCount: 0,
})

/** Replaces one type with what the API returned, keeping its local field setup. */
const replaceType = (departmentId: number, issueType: IssueTypeSchema) =>
  write(departmentId, (current) => ({
    ...current,
    issueTypes: (current.issueTypes ?? []).map((existing) =>
      existing.id === issueType.id ? toConfig(issueType, existing.fields) : existing),
  }))

const load = async(departmentId: number) => {
  try {
    const { status, data } = await client.issueTypes.listIssueTypes({ handler: { targetDepartmentId: departmentId } })
    write(departmentId, (current) => {
      if (status !== 200) {
        return { ...current, issueTypes: null, error: true }
      }
      const previous = new Map((current.issueTypes ?? []).map((issueType) => [issueType.id, issueType.fields]))
      return {
        ...current,
        error: false,
        issueTypes: data.map((issueType) => toConfig(issueType, previous.get(issueType.id) ?? unusedFields(current.fields))),
      }
    })
  } catch {
    write(departmentId, (current) => ({ ...current, issueTypes: null, error: true }))
  }
}

/**
 * A department's custom fields, without loading its types — for the issue side, which still
 * runs on mock data. Mock until the API has custom field endpoints.
 */
export const useDepartmentCustomFields = (departmentId: number) =>
  useSyncExternalStore(subscribe, () => read(departmentId).fields, () => LOADING.fields)

/**
 * A department's issue types (archived ones too, from the API) and custom fields (mock), with
 * the edits its admins can make. Type saves resolve to whether they worked; a refused one
 * reloads the types from the API.
 */
export const useDepartmentIssueTypes = (departmentId: number) => {
  const entry = useSyncExternalStore(subscribe, () => read(departmentId), () => LOADING)

  useEffect(() => {
    if (!entries.has(departmentId)) {
      void load(departmentId)
    }
  }, [departmentId])

  const handler = { targetDepartmentId: departmentId }

  const updateTypes = (change: (issueTypes: IssueTypeConfig[]) => IssueTypeConfig[]) =>
    write(departmentId, (current) => ({ ...current, issueTypes: change(current.issueTypes ?? []) }))

  const updateField = (fieldId: number, change: (field: CustomField) => CustomField) =>
    write(departmentId, (current) => ({
      ...current,
      fields: current.fields.map((field) => (field.id === fieldId ? change(field) : field)),
    }))

  const updateOption = (fieldId: number, optionId: number, change: (option: CustomFieldOption) => CustomFieldOption) =>
    updateField(fieldId, (field) => ({
      ...field,
      options: field.options.map((option) => (option.id === optionId ? change(option) : option)),
    }))

  // Every type lists every active field: add or drop the field from all of them.
  const addFieldToTypes = (issueTypes: IssueTypeConfig[] | null, fieldId: number) =>
    issueTypes && issueTypes.map((issueType) => ({
      ...issueType,
      fields: [...issueType.fields, { fieldId, used: false, required: false }],
    }))

  const removeFieldFromTypes = (issueTypes: IssueTypeConfig[] | null, fieldId: number) =>
    issueTypes && issueTypes.map((issueType) => ({
      ...issueType,
      fields: issueType.fields.filter((config) => config.fieldId !== fieldId),
    }))

  /** Runs a type request: keeps what the API returned, or reloads the types if it refused. */
  const saveType = async(request: Promise<{ status: number, data: IssueTypeSchema | { message: string } }>) => {
    try {
      const { status, data } = await request
      if (status === 200 && "id" in data) {
        replaceType(departmentId, data)
        return true
      }
    } catch {
      // handled below, like a refusal
    }
    await load(departmentId)
    return false
  }

  return {
    /** Empty while loading or after an error. */
    issueTypes: entry.issueTypes ?? [],
    loading: entry.issueTypes === null && !entry.error,
    error: entry.error,
    fields: entry.fields,

    /** Adds a type with everything off; resolves to its id, or `null` if the API refused it. */
    addIssueType: async(name: string) => {
      try {
        const { status, data } = await client.issueTypes.createIssueType({ handler, name, color: "ZINC" })
        if (status === 200) {
          updateTypes((issueTypes) => [...issueTypes, toConfig(data, unusedFields(read(departmentId).fields))])
          return data.id
        }
      } catch {
        // handled below, like a refusal
      }
      await load(departmentId)
      return null
    },
    /** Saves a type's name, badge and behaviour to the API; its fields stay local (mock). */
    saveIssueType: (issueType: IssueTypeConfig) => {
      updateTypes((issueTypes) => issueTypes.map((existing) => (existing.id === issueType.id ? issueType : existing)))
      return saveType(client.issueTypes.updateIssueType({
        handler,
        typeId: issueType.id,
        name: issueType.name,
        color: issueType.color,
        hasRequester: issueType.requester,
        publicReplies: issueType.publicReplies,
        slaEnabled: issueType.sla,
        slaTargets: fromSlaTargets(issueType.slaTargets),
      }))
    },
    setArchived: (id: number, archived: boolean) => {
      updateTypes((issueTypes) => issueTypes.map((existing) => (existing.id === id ? { ...existing, archived } : existing)))
      return saveType(client.issueTypes.setIssueTypeArchived({ handler, typeId: id, archived }))
    },

    addField: (name: string, kind: CustomFieldKind) => {
      const id = nextId++
      write(departmentId, (current) => ({
        ...current,
        fields: [...current.fields, { id, name, kind, issueCount: 0, archivedAt: null, options: [] }],
        issueTypes: addFieldToTypes(current.issueTypes, id),
      }))
    },
    renameField: (id: number, name: string) => updateField(id, (field) => ({ ...field, name })),
    /** Archived fields leave every type; issues keep their value, read-only. */
    archiveField: (id: number) =>
      write(departmentId, (current) => ({
        ...current,
        fields: current.fields.map((field) => (field.id === id ? { ...field, archivedAt: new Date().toISOString() } : field)),
        issueTypes: removeFieldFromTypes(current.issueTypes, id),
      })),
    /** Restored fields come back to every type, unused. */
    restoreField: (id: number) =>
      write(departmentId, (current) => ({
        ...current,
        fields: current.fields.map((field) => (field.id === id ? { ...field, archivedAt: null } : field)),
        issueTypes: addFieldToTypes(current.issueTypes, id),
      })),
    /** Only for a field never filled in. */
    deleteField: (id: number) =>
      write(departmentId, (current) => ({
        ...current,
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
