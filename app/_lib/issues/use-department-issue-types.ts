"use client"

import { useEffect, useSyncExternalStore } from "react"
import client from "@/sdk/client"
import type { CustomFieldSchema, IssueTypeListItemSchema, IssueTypeSchema } from "@/sdk/api"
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

const KINDS: Record<CustomFieldSchema["kind"], CustomFieldKind> = {
  TEXT: "text",
  SINGLE_SELECT: "singleSelect",
  MULTI_SELECT: "multiSelect",
  DATE: "date",
}

const API_KINDS: Record<CustomFieldKind, CustomFieldSchema["kind"]> = {
  text: "TEXT",
  singleSelect: "SINGLE_SELECT",
  multiSelect: "MULTI_SELECT",
  date: "DATE",
}

export const toCustomFieldKind = (kind: CustomFieldSchema["kind"]) => KINDS[kind]

const toField = (field: CustomFieldSchema): CustomField => ({
  ...field,
  kind: KINDS[field.kind],
  archivedAt: field.archivedAt as string | null,
})

/** A type's use of every active field: the ones it uses first, in its order, then the others, unused. */
const toTypeFields = (used: IssueTypeListItemSchema["fields"], fields: CustomField[]): IssueTypeField[] => {
  const active = fields.filter((field) => field.archivedAt === null)
  return [
    ...used.filter((config) => active.some((field) => field.id === config.fieldId)).map((config) => ({ ...config, used: true })),
    ...active
      .filter((field) => !used.some((config) => config.fieldId === field.id))
      .map((field) => ({ fieldId: field.id, used: false, required: false })),
  ]
}

const unusedFields = (fields: CustomField[]) => toTypeFields([], fields)

type Entry = {
  /** From the API; `null` while loading or after an error. */
  issueTypes: IssueTypeConfig[] | null
  error: boolean
  fields: CustomField[]
  /** The API refused the last change to a field, which was put back. */
  fieldSaveFailed: boolean
}

// Shared by every component that reads a department's types or fields, so an edit on one shows
// on the others; a field's changes show in every type that uses it.
const entries = new Map<number, Entry>()
const listeners = new Set<() => void>()

const LOADING: Entry = { issueTypes: null, error: false, fields: [], fieldSaveFailed: false }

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

/** An API type as the settings edit it. */
const toConfig = (issueType: IssueTypeSchema, fields: IssueTypeField[], issueCount: number): IssueTypeConfig => ({
  id: issueType.id,
  name: issueType.name,
  color: issueType.color,
  requester: issueType.hasRequester,
  publicReplies: issueType.publicReplies,
  sla: issueType.slaEnabled,
  slaTargets: toSlaTargets(issueType.slaTargets),
  fields,
  archived: issueType.archived,
  issueCount,
})

/** Replaces one type with what the API returned; its fields are saved apart. */
const replaceType = (departmentId: number, issueType: IssueTypeSchema) =>
  write(departmentId, (current) => ({
    ...current,
    issueTypes: (current.issueTypes ?? []).map((existing) =>
      existing.id === issueType.id ? toConfig(issueType, existing.fields, existing.issueCount) : existing),
  }))

const load = async(departmentId: number) => {
  const handler = { targetDepartmentId: departmentId }
  try {
    const [types, customFields] = await Promise.all([
      client.issueTypes.listIssueTypes({ handler }),
      client.customFields.listCustomFields({ handler }),
    ])
    write(departmentId, (current) => {
      if (types.status !== 200 || customFields.status !== 200) {
        return { ...current, issueTypes: null, error: true }
      }
      const fields = customFields.data.map(toField)
      return {
        ...current,
        error: false,
        fields,
        issueTypes: types.data.map((issueType) => toConfig(issueType, toTypeFields(issueType.fields, fields), issueType.issueCount)),
      }
    })
  } catch {
    write(departmentId, (current) => ({ ...current, issueTypes: null, error: true }))
  }
}

/**
 * A department's issue types and custom fields (archived ones too), with the edits its admins can
 * make. Type saves resolve to whether they worked; a refused save reloads both from the API.
 */
export const useDepartmentIssueTypes = (departmentId: number) => {
  const entry = useSyncExternalStore(subscribe, () => read(departmentId), () => LOADING)

  useEffect(() => {
    // 0 stands for "no department" (e.g. issues across departments): nothing to load
    if (departmentId > 0 && !entries.has(departmentId)) {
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

  /**
   * Runs a field request: keeps the field the API returned, or reloads and flags it if it refused.
   * With `reload`, loads again after it worked too: the change shows in every type.
   */
  const saveField = async(request: Promise<{ status: number, data: CustomFieldSchema | { message: string } }>, reload = false) => {
    write(departmentId, (current) => ({ ...current, fieldSaveFailed: false }))
    try {
      const { status, data } = await request
      if (status === 200 && "id" in data) {
        if (reload) {
          await load(departmentId)
        } else {
          updateField(data.id, () => toField(data))
        }
        return
      }
    } catch {
      // handled below, like a refusal
    }
    await load(departmentId)
    write(departmentId, (current) => ({ ...current, fieldSaveFailed: true }))
  }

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
    fieldSaveFailed: entry.fieldSaveFailed,

    /** Adds a type with everything off; resolves to its id, or `null` if the API refused it. */
    addIssueType: async(name: string) => {
      try {
        const { status, data } = await client.issueTypes.createIssueType({ handler, name, color: "ZINC" })
        if (status === 200) {
          // a new type has no issues yet
          updateTypes((issueTypes) => [...issueTypes, toConfig(data, unusedFields(read(departmentId).fields), 0)])
          return data.id
        }
      } catch {
        // handled below, like a refusal
      }
      await load(departmentId)
      return null
    },
    /** Saves a type's name, badge, behaviour and fields to the API. */
    saveIssueType: async(issueType: IssueTypeConfig) => {
      updateTypes((issueTypes) => issueTypes.map((existing) => (existing.id === issueType.id ? issueType : existing)))
      const saved = await saveType(client.issueTypes.updateIssueType({
        handler,
        typeId: issueType.id,
        name: issueType.name,
        color: issueType.color,
        hasRequester: issueType.requester,
        publicReplies: issueType.publicReplies,
        slaEnabled: issueType.sla,
        slaTargets: fromSlaTargets(issueType.slaTargets),
      }))
      if (!saved) {
        return false
      }
      try {
        const { status } = await client.issueTypes.setIssueTypeFields({
          handler,
          typeId: issueType.id,
          fields: issueType.fields.filter((config) => config.used).map(({ fieldId, required }) => ({ fieldId, required })),
        })
        if (status === 200) {
          return true
        }
      } catch {
        // handled below, like a refusal
      }
      await load(departmentId)
      return false
    },
    setArchived: (id: number, archived: boolean) => {
      updateTypes((issueTypes) => issueTypes.map((existing) => (existing.id === id ? { ...existing, archived } : existing)))
      return saveType(client.issueTypes.setIssueTypeArchived({ handler, typeId: id, archived }))
    },

    addField: (name: string, kind: CustomFieldKind) =>
      saveField(client.customFields.createCustomField({ handler, name, kind: API_KINDS[kind] }), true),
    /** Shows a name while it's typed; `saveFieldName` saves it. */
    renameField: (id: number, name: string) => updateField(id, (field) => ({ ...field, name })),
    saveFieldName: (id: number, name: string) => saveField(client.customFields.updateCustomField({ handler, fieldId: id, name })),
    /** Archived fields leave every type; issues keep their value, read-only. */
    archiveField: (id: number) => saveField(client.customFields.updateCustomField({ handler, fieldId: id, archived: true }), true),
    /** Restored fields come back to the types that used them. */
    restoreField: (id: number) => saveField(client.customFields.updateCustomField({ handler, fieldId: id, archived: false }), true),
    /** Only for a field never filled in. */
    deleteField: async(id: number) => {
      write(departmentId, (current) => ({ ...current, fieldSaveFailed: false }))
      const { status } = await client.customFields.deleteCustomField({ handler, fieldId: id }).catch(() => ({ status: 0 }))
      await load(departmentId)
      if (status !== 200) {
        write(departmentId, (current) => ({ ...current, fieldSaveFailed: true }))
      }
    },

    addOption: (fieldId: number, name: string) => saveField(client.customFields.createCustomFieldOption({ handler, fieldId, name })),
    /** Shows a name while it's typed; `saveOptionName` saves it. */
    renameOption: (fieldId: number, optionId: number, name: string) =>
      updateOption(fieldId, optionId, (option) => ({ ...option, name })),
    saveOptionName: (fieldId: number, optionId: number, name: string) =>
      saveField(client.customFields.updateCustomFieldOption({ handler, fieldId, optionId, name })),
    setOptionArchived: (fieldId: number, optionId: number, archived: boolean) =>
      saveField(client.customFields.updateCustomFieldOption({ handler, fieldId, optionId, archived })),
    /** Only for an option no issue has. */
    deleteOption: (fieldId: number, optionId: number) =>
      saveField(client.customFields.deleteCustomFieldOption({ handler, fieldId, optionId })),
    /** Shows an option at `index` among the field's active options, live while it's dragged; `saveOptionPosition` saves it. */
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
    saveOptionPosition: (fieldId: number, optionId: number) => {
      const active = read(departmentId).fields.find((field) => field.id === fieldId)?.options.filter((option) => !option.archived) ?? []
      const position = active.findIndex((option) => option.id === optionId)
      return saveField(client.customFields.moveCustomFieldOption({ handler, fieldId, optionId, position: Math.max(position, 0) }))
    },
  }
}
