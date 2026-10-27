"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { ChevronDown, ChevronRight, Plus, Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { Menu } from "@/app/_components/menu/Menu"

export type FilterFieldKind = "select" | "text" | "date"

export type FilterFieldOption = {
  id: string
  label: string
  /** Shown greyed out with an "Archived" tag: old issues can still have it. */
  archived?: boolean
}

export type FilterField = {
  id: string
  label: string
  kind: FilterFieldKind
  /** The choices of a `select` field. */
  options?: FilterFieldOption[]
}

export type FilterFieldGroup = {
  id: string
  /** The group's heading, e.g. "All issues" or "Support fields". */
  label: string
  fields: FilterField[]
}

export type FilterOperator = "isAnyOf" | "isNoneOf" | "contains" | "before" | "after" | "between"

/**
 * One field's filter. `values` holds option ids for a `select` field, the text
 * for `contains`, and YYYY-MM-DD dates for the date operators (two for `between`).
 */
export type AppliedFilter = {
  field: FilterField
  operator: FilterOperator
  values: string[]
}

const OPERATORS: Record<FilterFieldKind, FilterOperator[]> = {
  select: ["isAnyOf", "isNoneOf"],
  text: ["contains"],
  date: ["before", "after", "between"],
}

type Draft = Pick<AppliedFilter, "operator" | "values">

const isComplete = ({ operator, values }: Draft) =>
  operator === "between" ? values.length === 2 && values.every(Boolean) : values.some(Boolean)

type AddFilterPopoverProps = {
  /** The trigger's id; prefixes the ids inside. */
  id: string
  groups: FilterFieldGroup[]
  /** Filters already applied: picking one of their fields starts from its values. */
  applied: AppliedFilter[]
  /** Gets the field's new filter; empty `values` means the field is no longer filtered. */
  onApply: (filter: AppliedFilter) => void
}

/**
 * "+ Filter" and the panel it opens: the fields on the left (searchable, in
 * groups), the picked field's operator and values on the right, then Clear and
 * Apply. Closes on click outside and Escape, which returns focus to the trigger.
 */
export const AddFilterPopover = ({ id, groups, applied, onApply }: AddFilterPopoverProps) => {
  const t = useTranslations("addFilterPopover")
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [field, setField] = useState<FilterField | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelId = `${id}-panel`
  const searchId = `${id}-search`

  useEffect(() => {
    if (!open) {
      return
    }
    document.getElementById(searchId)?.focus()

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open, searchId])

  const openPanel = () => {
    setQuery("")
    setField(null)
    setDraft(null)
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    document.getElementById(id)?.focus()
  }

  // The operator menu handles its own Escape first (and prevents its default).
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault()
      close()
    }
  }

  const pickField = (next: FilterField) => {
    const existing = applied.find((filter) => filter.field.id === next.id)
    setField(next)
    setDraft(existing ? { operator: existing.operator, values: existing.values } : { operator: OPERATORS[next.kind][0], values: [] })
  }

  const search = query.trim().toLocaleLowerCase()
  const visibleGroups = groups
    .map((group) => ({ ...group, fields: group.fields.filter((item) => item.label.toLocaleLowerCase().includes(search)) }))
    .filter((group) => group.fields.length > 0)

  const isApplied = !!field && applied.some((filter) => filter.field.id === field.id)

  const apply = () => {
    if (!field || !draft) {
      return
    }
    onApply({ field, operator: draft.operator, values: isComplete(draft) ? draft.values : [] })
    close()
  }

  const changeOperator = (operator: FilterOperator) =>
    setDraft((current) => current && { operator, values: current.values.slice(0, operator === "between" ? 2 : 1) })

  const setValue = (index: number, value: string) =>
    setDraft((current) => {
      if (!current) {
        return current
      }
      const values = [...current.values]
      values[index] = value
      return { ...current, values: Array.from(values, (entry) => entry ?? "") }
    })

  const toggleOption = (optionId: string, checked: boolean) =>
    setDraft(
      (current) =>
        current && {
          ...current,
          values: checked ? [...current.values, optionId] : current.values.filter((value) => value !== optionId),
        },
    )

  const renderValues = (current: FilterField, currentDraft: Draft) => {
    if (current.kind === "select") {
      const options = current.options ?? []
      if (!options.length) {
        return <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noOptions")}</p>
      }
      return (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="sr-only">{current.label}</legend>
          {options.map((option) => (
            <Checkbox
              key={option.id}
              id={`${id}-${current.id}-${option.id}`}
              checked={currentDraft.values.includes(option.id)}
              onChange={(event) => toggleOption(option.id, event.target.checked)}
              label={
                option.archived ? (
                  <span className="inline-flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                    {option.label}
                    <span className="rounded border border-black/10 px-1.5 text-[10.5px] dark:border-white/15">
                      {t("archived")}
                    </span>
                  </span>
                ) : (
                  option.label
                )
              }
            />
          ))}
        </fieldset>
      )
    }

    if (current.kind === "text") {
      return (
        <Input
          id={`${id}-${current.id}-value`}
          size="sm"
          aria-label={current.label}
          placeholder={t("textPlaceholder")}
          value={currentDraft.values[0] ?? ""}
          onChange={(event) => setValue(0, event.target.value)}
        />
      )
    }

    return currentDraft.operator === "between" ? (
      <div className="flex flex-col gap-3">
        <DateInput
          id={`${id}-${current.id}-from`}
          size="sm"
          label={t("from")}
          value={currentDraft.values[0] ?? ""}
          onChange={(value) => setValue(0, value)}
        />
        <DateInput
          id={`${id}-${current.id}-to`}
          size="sm"
          label={t("to")}
          min={currentDraft.values[0] || undefined}
          value={currentDraft.values[1] ?? ""}
          onChange={(value) => setValue(1, value)}
        />
      </div>
    ) : (
      <DateInput
        id={`${id}-${current.id}-value`}
        size="sm"
        aria-label={current.label}
        value={currentDraft.values[0] ?? ""}
        onChange={(value) => setValue(0, value)}
      />
    )
  }

  return (
    <div ref={containerRef} className="relative inline-flex">
      <Button
        id={id}
        variant="secondary"
        size="sm"
        icon={Plus}
        className="border-dashed"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        {t("trigger")}
      </Button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={t("title")}
          onKeyDown={handleKeyDown}
          className="absolute top-full left-0 z-30 mt-1 flex w-[30rem] max-w-[calc(100vw-2rem)] flex-col rounded-xl border border-black/8 bg-white shadow-lg sm:h-[28rem] sm:flex-row dark:border-white/[.145] dark:bg-zinc-950"
        >
          <div className="flex max-h-56 shrink-0 flex-col gap-0.5 overflow-y-auto border-b border-black/8 p-2 sm:max-h-none sm:w-52 sm:border-r sm:border-b-0 dark:border-white/[.145]">
            <Input
              id={searchId}
              type="search"
              size="sm"
              prepend={<Search aria-hidden className="size-4" />}
              aria-label={t("search")}
              placeholder={t("search")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {visibleGroups.map((group) => (
              <div key={group.id} role="group" aria-labelledby={`${id}-group-${group.id}`} className="flex flex-col gap-0.5">
                <span
                  id={`${id}-group-${group.id}`}
                  className="px-2 pt-2.5 pb-1 text-[11px] font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400"
                >
                  {group.label}
                </span>
                {group.fields.map((item) => {
                  const active = field?.id === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickField(item)}
                      className={`flex h-8 w-full shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm outline-none focus-visible:outline-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
                        active
                          ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
                          : "text-zinc-700 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {active && <ChevronRight aria-hidden className="size-4 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            ))}
            {!visibleGroups.length && <p className="px-2 py-3 text-sm text-zinc-500 dark:text-zinc-400">{t("noFields")}</p>}
          </div>

          <div className="flex min-h-48 min-w-0 flex-1 flex-col gap-3 p-4">
            {!field || !draft ? (
              <p className="m-auto text-center text-sm text-zinc-500 dark:text-zinc-400">{t("pickField")}</p>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{field.label}</h3>
                <div className="flex">
                  {OPERATORS[field.kind].length > 1 ? (
                    <Menu
                      id={`${id}-operator`}
                      items={OPERATORS[field.kind].map((operator) => ({
                        id: operator,
                        label: t(`operators.${operator}`),
                        onSelect: () => changeOperator(operator),
                      }))}
                      trigger={{
                        variant: "secondary",
                        size: "sm",
                        icon: ChevronDown,
                        iconPosition: "right",
                        children: t(`operators.${draft.operator}`),
                      }}
                    />
                  ) : (
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">{t(`operators.${draft.operator}`)}</span>
                  )}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto border-t border-black/8 pt-3 dark:border-white/[.145]">
                  {renderValues(field, draft)}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDraft((current) => current && { ...current, values: [] })}
                  >
                    {t("clear")}
                  </Button>
                  <Button size="sm" disabled={!isComplete(draft) && !isApplied} onClick={apply}>
                    {t("apply")}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
