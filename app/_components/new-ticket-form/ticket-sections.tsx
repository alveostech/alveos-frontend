"use client"

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react"
import { Globe, Lock, Pencil, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Checklist } from "@/app/_components/checklist/Checklist"
import { DashedAddButton } from "@/app/_components/dashed-add-button/DashedAddButton"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { FavoriteButton } from "@/app/_components/favorite-button/FavoriteButton"
import { FieldRow } from "@/app/_components/field-row/FieldRow"
import { FileDropZone } from "@/app/_components/file-drop-zone/FileDropZone"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Menu } from "@/app/_components/menu/Menu"
import { CREATE_TYPES, PRIMARY_BUTTON_CLASSES, SECONDARY_BUTTON_CLASSES } from "@/app/_components/new-issue-modal/NewIssueModal"
import { OptionChip, OptionSwatch } from "@/app/_components/option-chip/OptionChip"
import { PersonChip } from "@/app/_components/person-chip/PersonChip"
import { PrioritySelect } from "@/app/_components/priority-select/PrioritySelect"
import {
  CARD_CLASSES,
  CARD_TITLE_CLASSES,
  CHECKBOX_CLASSES,
  ERROR_TEXT_CLASSES,
  FIELD_CLASSES,
  LINK_CLASSES,
  PANEL_CLASSES,
  RESPONDING_TEAM,
  TYPE_COLORS,
  TYPE_MENU_CLASSES,
  TYPE_TRIGGER_CLASSES,
} from "./styles"
import type { NewTicketDraft } from "./use-new-ticket-draft"

/*
 * The pieces both creation drawers ("Form only" and "Form + AI Assistant") are built from.
 * Each takes the shared draft; the AI one adds its own parts around them.
 */

type NewTicketShellProps = {
  open: boolean
  onClose: () => void
  onSubmit: (event: FormEvent) => void
  children: ReactNode
}

/** The drawer, the centred column and the Cancel / Create ticket row. */
export const NewTicketShell = ({ open, onClose, onSubmit, children }: NewTicketShellProps) => {
  const t = useTranslations("newTicketForm")

  return (
    <Drawer open={open} onClose={onClose} size="lg" title={t("title")} className={PANEL_CLASSES}>
      <div className="@container">
        <form
          noValidate
          onSubmit={onSubmit}
          className="mx-auto flex max-w-[820px] flex-col gap-4 px-6 pt-8 pb-12 @max-[760px]:px-4 @max-[760px]:pt-6 @max-[760px]:pb-8"
        >
          {children}
          <div className="flex justify-end gap-2.5 pt-1">
            <Button variant="secondary" onClick={onClose} className={SECONDARY_BUTTON_CLASSES}>
              {t("cancel")}
            </Button>
            <Button type="submit" icon={Plus} className={PRIMARY_BUTTON_CLASSES}>
              {t("create")}
            </Button>
          </div>
        </form>
      </div>
    </Drawer>
  )
}

type TitleBoxProps = {
  id: string
  value: string
  onChange: (value: string) => void
  invalid: boolean
  errorId: string
}

/**
 * The title in a box, read-only until its pencil is pressed. Enter or a click elsewhere keeps
 * the change, Escape undoes it. The box grows with the title (a hidden copy sizes the grid).
 */
const TitleBox = ({ id, value, onChange, invalid, errorId }: TitleBoxProps) => {
  const t = useTranslations("newTicketForm")
  const [editing, setEditing] = useState(false)
  const [before, setBefore] = useState("")
  const [wasInvalid, setWasInvalid] = useState(invalid)
  const inputRef = useRef<HTMLInputElement>(null)
  const pencilRef = useRef<HTMLButtonElement>(null)

  const start = () => {
    setBefore(value)
    setEditing(true)
  }

  // A failed submit with no title opens the box, so the title can be typed in straight away.
  if (invalid !== wasInvalid) {
    setWasInvalid(invalid)
    if (invalid && !editing) {
      start()
    }
  }

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const stop = (restore = false) => {
    if (restore) {
      onChange(before)
    }
    setEditing(false)
    pencilRef.current?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      // Inside the form, Enter would submit it.
      event.preventDefault()
      stop()
    } else if (event.key === "Escape") {
      // Keep Escape from closing the drawer.
      event.preventDefault()
      event.stopPropagation()
      stop(true)
    }
  }

  return (
    <div
      className={`relative min-w-0 rounded-lg border py-1 pr-9 pl-3 transition-colors ${
        invalid ? "border-[#B3261E]" : editing ? "border-[#0B6670]" : "border-[#DCE4E3]"
      }`}
    >
      <div className="grid min-w-0 text-[22px] font-semibold tracking-[-0.01em]">
        <span aria-hidden className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre">
          {value || " "}
        </span>
        <input
          ref={inputRef}
          id={id}
          required
          readOnly={!editing}
          tabIndex={editing ? 0 : -1}
          maxLength={200}
          autoComplete="off"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => setEditing(false)}
          className={`col-start-1 row-start-1 w-full min-w-[2ch] bg-transparent text-[#12201F] outline-none ${editing ? "" : "pointer-events-none"}`}
        />
      </div>
      <button
        ref={pencilRef}
        type="button"
        aria-label={t("editTitle")}
        title={t("editTitle")}
        aria-pressed={editing}
        // Keeps the input focused, so pressing the pencil while editing doesn't blur it first.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => (editing ? stop() : start())}
        className={`absolute top-1 right-1 grid size-6 cursor-pointer place-items-center rounded-md transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670] ${
          editing ? "text-[#0B6670]" : "text-[#4F6260]"
        }`}
      >
        <Pencil aria-hidden className="size-3.5" strokeWidth={2} />
      </button>
    </div>
  )
}

type TicketMainCardProps = {
  draft: NewTicketDraft
  /** After the CREATED chip, e.g. the work mode. */
  extraChip?: ReactNode
  /** The description section, below a divider. */
  children: ReactNode
}

/** Title, what the first step picked, who sees the ticket, and the description passed as children. */
export const TicketMainCard = ({ draft, extraChip, children }: TicketMainCardProps) => {
  const t = useTranslations("newTicketForm")
  const tTypes = useTranslations("newIssueModal.types")
  const { ids, title, titleError, audience, type } = draft

  return (
    <section className={`${CARD_CLASSES} flex flex-col gap-3.5 px-6 py-[22px] shadow-[0_1px_2px_rgba(12,42,45,0.04)]`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <label htmlFor={ids.title} className="sr-only">
            {t("titleLabel")}
          </label>
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <TitleBox
              id={ids.title}
              value={title}
              onChange={draft.setTitle}
              invalid={titleError}
              errorId={ids.titleError}
            />
            <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-[#E6F4F2] px-2.5 text-[11px] font-bold tracking-[0.08em] text-[#0B6670] uppercase">
              {t("newBadge")}
            </span>
          </div>
          <FavoriteButton active={draft.favorite} onToggle={() => draft.setFavorite((current) => !current)} />
        </div>
        {titleError && (
          <p id={ids.titleError} className={ERROR_TEXT_CLASSES}>
            {t("titleRequired")}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <OptionChip
          icon={audience === "internal" ? Lock : Globe}
          title={t("changeAudience")}
          onClick={() => draft.setAudience((current) => (current === "internal" ? "external" : "internal"))}
        >
          {t(`audiences.${audience}`)}
        </OptionChip>
        <div className={TYPE_MENU_CLASSES}>
          <Menu
            id={ids.type}
            trigger={{
              variant: "secondary",
              size: "sm",
              title: t("changeType"),
              className: TYPE_TRIGGER_CLASSES,
              children: (
                <>
                  <OptionSwatch color={TYPE_COLORS[type]} />
                  {tTypes(`${type}.label`)}
                </>
              ),
            }}
            items={CREATE_TYPES.map((value) => ({ id: value, label: tTypes(`${value}.label`), onSelect: () => draft.setType(value) }))}
          />
        </div>
        <span className="inline-flex h-8 items-center rounded bg-[#DFE3E6] px-2 text-[11px] font-bold tracking-[0.05em] text-[#2E3B4E] uppercase">
          {t("created")}
        </span>
        {extraChip}
        <span className="ml-1 text-xs text-[#4F6260]">{t("setInFirstStep")}</span>
      </div>

      <Callout tone={audience === "external" ? "warning" : "accent"}>{t(`visibility.${audience}`)}</Callout>

      <div className="flex flex-col gap-2 border-t border-[#E3E9E8] pt-3.5">{children}</div>
    </section>
  )
}

/** The description's error under the field, shared by both description sections. */
export const DescriptionError = ({ draft }: { draft: NewTicketDraft }) => {
  const t = useTranslations("newTicketForm")
  return draft.bodyError ? (
    <p id={draft.ids.bodyError} className={ERROR_TEXT_CLASSES}>
      {t("descriptionRequired")}
    </p>
  ) : null
}

/** People, department or customer, approval, priority, due date and labels. */
export const DetailsCard = ({ draft, requester, badge }: { draft: NewTicketDraft, requester: string, badge?: ReactNode }) => {
  const t = useTranslations("newTicketForm")
  const { ids } = draft
  const addPerson = <DashedAddButton>{t("addPerson")}</DashedAddButton>
  const addDepartment = <DashedAddButton>{t("addDepartment")}</DashedAddButton>

  return (
    <section className={`${CARD_CLASSES} px-6 pt-1.5 pb-2.5`}>
      <div className="mt-3.5 mb-1 flex flex-wrap items-center gap-2">
        <h3 className={CARD_TITLE_CLASSES}>{t("details")}</h3>
        {badge}
      </div>
      <FieldRow label={t("requester")} required>
        <div className="flex flex-wrap items-center gap-2.5">
          <PersonChip name={requester} label={t("you", { name: requester })} />
          {addPerson}
          <button type="button" className={LINK_CLASSES}>
            {t("onBehalf")}
          </button>
        </div>
      </FieldRow>
      {draft.audience === "internal" ? (
        <FieldRow label={t("department")} required>
          {addDepartment}
        </FieldRow>
      ) : (
        <>
          <FieldRow label={t("customer")} htmlFor={ids.customer} required>
            <input
              id={ids.customer}
              type="search"
              autoComplete="off"
              placeholder={t("customerPlaceholder")}
              value={draft.customer}
              onChange={(event) => draft.setCustomer(event.target.value)}
              className={`${FIELD_CLASSES} h-[38px] w-full px-3 text-sm placeholder:text-[#8A9A98]`}
            />
          </FieldRow>
          <FieldRow label={t("respondingTeam")}>
            <span className="inline-flex h-9 items-center rounded-lg border border-[#DCE4E3] px-3 text-[13.5px] text-[#12201F]">
              {RESPONDING_TEAM}
            </span>
          </FieldRow>
        </>
      )}
      <FieldRow label={t("approver")} alignTop>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {addPerson}
            <span className="text-xs text-[#4F6260]">{t("approverHint")}</span>
          </div>
          <div className={CHECKBOX_CLASSES}>
            <Checkbox
              id={ids.approval}
              label={t("needsApproval")}
              checked={draft.needsApproval}
              onChange={(event) => draft.setNeedsApproval(event.target.checked)}
              className="border-[#B5C4C2]! bg-white! checked:border-[#0B6670]! checked:bg-[#0B6670]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
            />
          </div>
        </div>
      </FieldRow>
      <FieldRow label={t("priority")} htmlFor={ids.priority}>
        <PrioritySelect id={ids.priority} value={draft.priority} onChange={draft.setPriority} />
      </FieldRow>
      <FieldRow label={t("dueDate")} htmlFor={ids.due}>
        <input
          id={ids.due}
          type="date"
          value={draft.due}
          onChange={(event) => draft.setDue(event.target.value)}
          className={`${FIELD_CLASSES} h-9 px-2.5 text-[13.5px]`}
        />
      </FieldRow>
      <FieldRow label={t("assignee")}>
        <div className="flex flex-wrap items-center gap-2.5">
          {addPerson}
          <button type="button" className={LINK_CLASSES}>
            {t("assignToMe")}
          </button>
        </div>
      </FieldRow>
      <FieldRow label={t("followers")}>
        <div className="flex flex-wrap items-center gap-2">
          {addPerson}
          <span className="text-[12.5px] text-[#4F6260]">{t("or")}</span>
          {addDepartment}
        </div>
      </FieldRow>
      <FieldRow label={t("labels")}>
        <DashedAddButton size="sm">{t("addLabel")}</DashedAddButton>
      </FieldRow>
    </section>
  )
}

export const ChecklistCard = ({ draft, badge }: { draft: NewTicketDraft, badge?: ReactNode }) => (
  <section className={`${CARD_CLASSES} px-6 pt-[18px] pb-5`}>
    <Checklist
      id={draft.ids.tasks}
      items={draft.tasks}
      badge={badge}
      onToggle={(taskId) =>
        draft.setTasks((current) => current.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task)))
      }
      onAdd={(text) => draft.setTasks((current) => [...current, { id: crypto.randomUUID(), text, done: false }])}
    />
  </section>
)

export const AttachmentsCard = ({ draft }: { draft: NewTicketDraft }) => {
  const t = useTranslations("newTicketForm")

  return (
    <section className={`${CARD_CLASSES} flex flex-col gap-3 px-6 pt-[18px] pb-5`}>
      <h3 className={CARD_TITLE_CLASSES}>{t("attachments")}</h3>
      <FileDropZone
        id={draft.ids.files}
        files={draft.files}
        onAdd={(added) => draft.setFiles((current) => [...current, ...added])}
        onRemove={(index) => draft.setFiles((current) => current.filter((_, at) => at !== index))}
      />
    </section>
  )
}
