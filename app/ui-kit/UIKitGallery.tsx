"use client"

import { useState } from "react"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import {
  Check,
  Trash2,
  ArrowRight,
  CircleAlert,
  BookOpen,
  Building2,
  Ticket as TicketIcon,
  Folder,
  Globe,
  Lock,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  Plus,
  Upload,
  X,
} from "lucide-react"
import { Button } from "@/app/_components/button/Button"
import { MentionMenu } from "@/app/_components/mention-menu/MentionMenu"
import { MessageAttachments } from "@/app/_components/message-attachments/MessageAttachments"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Radio } from "@/app/_components/input/Radio"
import { RadioCardGroup } from "@/app/_components/input/RadioCardGroup"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Select } from "@/app/_components/input/Select"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { EmailListInput } from "@/app/_components/input/EmailListInput"
import { Switch } from "@/app/_components/input/Switch"
import { ThemeToggle } from "@/app/_components/theme-toggle/ThemeToggle"
import { WeekdayPicker, type Weekday } from "@/app/_components/weekday-picker/WeekdayPicker"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { Callout } from "@/app/_components/callout/Callout"
import { AiBadge } from "@/app/_components/ai-badge/AiBadge"
import { DashedAddButton } from "@/app/_components/dashed-add-button/DashedAddButton"
import { FavoriteButton } from "@/app/_components/favorite-button/FavoriteButton"
import { FollowersAvatars } from "@/app/_components/followers-field/FollowersAvatars"
import { FollowersField } from "@/app/_components/followers-field/FollowersField"
import { FileDropZone } from "@/app/_components/file-drop-zone/FileDropZone"
import { OptionChip } from "@/app/_components/option-chip/OptionChip"
import { PersonChip } from "@/app/_components/person-chip/PersonChip"
import { RichTextInput } from "@/app/_components/rich-text-input/RichTextInput"
import { OrganizationSwitcher } from "@/app/_components/organization-switcher/OrganizationSwitcher"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { WelcomeBanner } from "@/app/_components/welcome-banner/WelcomeBanner"
import { CountTile } from "@/app/_components/count-tile/CountTile"
import { LinkArticleModal } from "@/app/_components/link-article-modal/LinkArticleModal"
import { LinkedArticleRow } from "@/app/_components/linked-article-row/LinkedArticleRow"
import type { KnowledgeItem } from "@/app/_lib/knowledge/types"
import { ConsequenceCard } from "@/app/_components/consequence-card/ConsequenceCard"
import { AddProjectMembersModal } from "@/app/_components/add-project-members-modal/AddProjectMembersModal"
import { MOCK_PEOPLE, mockProjectAudience } from "@/app/_lib/issues/people-mock"
import { SupervisionCard, WhoSeesItCard } from "@/app/_components/project-audience/ProjectAudienceCards"
import { DepartmentChip } from "@/app/_components/department-chip/DepartmentChip"
import { StatCard } from "@/app/_components/stat-card/StatCard"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { SearchableFilterChip } from "@/app/_components/filter-chip/SearchableFilterChip"
import { Chip } from "@/app/_components/chip/Chip"
import { StatusDot } from "@/app/_components/status-dot/StatusDot"
import { AssistantPanel } from "@/app/_components/assistant-panel/AssistantPanel"
import { RecordPanel, RecordIcon } from "@/app/_components/record-panel/RecordPanel"
import { Modal, type ModalSize } from "@/app/_components/dialog/Modal"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Drawer, type DrawerSize } from "@/app/_components/dialog/Drawer"
import { MarkdownEditor } from "@/app/_components/markdown-editor/MarkdownEditor"
import { TreeView } from "@/app/_components/tree-view/TreeView"
import { Menu } from "@/app/_components/menu/Menu"
import { Avatar, AvatarStack } from "@/app/_components/avatar/Avatar"
import { ShareButton } from "@/app/_components/share-button/ShareButton"

// Sample knowledge items for the gallery's linked-item rows
const galleryItem = (id: number, type: KnowledgeItem["type"], title: string, departmentId: number | null) =>
  ({ id, type, title, departmentId, folderId: null, url: type === "WEBSITE" ? "https://example.com" : null }) as KnowledgeItem
const GALLERY_KNOWLEDGE = [
  { item: galleryItem(1, "ARTICLE", "X200 descaling procedure", 1), departmentName: "Support" },
  { item: galleryItem(2, "DOCUMENT", "X200 spare parts list.pdf", 2), departmentName: "Operations" },
  { item: galleryItem(3, "WEBSITE", "Manufacturer manuals", null), departmentName: null },
]
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { CreationDraftChat } from "@/app/_components/creation-draft-chat/CreationDraftChat"
import { OrganizationProposalEditor } from "@/app/_components/organization-proposal-editor/OrganizationProposalEditor"
import type { OrganizationProposal } from "@/app/_lib/creation-drafts/creation-drafts"

const GALLERY_ORGANIZATIONS = [
  { id: 1, name: "Acme Corp", role: "ADMIN" },
  { id: 2, name: "Globex", role: "MEMBER" },
  { id: 3, name: "Initech", role: "MEMBER" },
]

const GALLERY_RECORD_ITEMS = [
  {
    id: "ticket-48213",
    label: "Billing webhooks stopped after the plan renewal",
    href: "/dashboard",
    icon: <RecordIcon icon={TicketIcon} tone="accent" label="Ticket" />,
    context: "#48213 · Velca Group",
    meta: "4 min ago",
  },
  {
    id: "ticket-48207",
    label: "401 error on every API call in production",
    href: "/dashboard",
    icon: <RecordIcon icon={CircleAlert} tone="danger" label="SLA breached" />,
    context: "Routed to you · Kubico SRL",
    meta: "12 min ago",
  },
  {
    id: "customer-kubico",
    label: "Kubico SRL",
    href: "/dashboard",
    icon: <RecordIcon icon={Building2} tone="warning" label="Customer" />,
    context: "Enterprise · 4 open tickets",
    meta: "18 min ago",
  },
  {
    id: "article-401",
    label: "Debugging 401 errors on production API keys",
    href: "/dashboard",
    icon: <RecordIcon icon={BookOpen} tone="success" label="Article" />,
    context: "API integrations",
    meta: "31 min ago",
  },
  {
    id: "external-status",
    label: "Status page",
    href: "https://example.com",
    icon: <RecordIcon icon={BookOpen} label="Article" />,
    meta: "Yesterday",
    external: true,
  },
]

// Labels for the creatable multi-select: type a new one to add it.
const GALLERY_LABELS = ["billing", "hardware", "urgent"].map((label) => ({ value: label, label }))

const GALLERY_PEOPLE = [
  { value: "ada", label: "Ada Lovelace", subtitle: "ada@example.com" },
  { value: "grace", label: "Grace Hopper", subtitle: "grace@example.com" },
  { value: "alan", label: "Alan Turing", subtitle: "alan@example.com" },
]

const GALLERY_TREE = [
  {
    id: "organization",
    label: "Acme Corp",
    icon: Globe,
    children: [
      {
        id: "policies",
        label: "Policies",
        icon: Folder,
        children: [
          { id: "hr", label: "HR", icon: Folder },
          {
            id: "security",
            label: "Security",
            icon: Folder,
            children: [{ id: "incidents", label: "Incidents", icon: Folder }],
          },
        ],
      },
      { id: "company", label: "Company", icon: Folder },
    ],
  },
]

const GALLERY_MENTION_PEOPLE = [
  { id: 1, name: "Marco Rossi" },
  { id: 2, name: "Maria Popescu" },
  { id: 3, name: "Mathias Weber" },
]

// Gallery-only: clicking one asks the API for a download URL, which fails here.
const GALLERY_ATTACHMENTS = [
  { id: 1, issueId: 0, fileName: "error-log.txt", size: 18_400 },
  { id: 2, issueId: 0, fileName: "screenshot-checkout.png", size: 2_350_000 },
]

const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <section className="mb-14">
    <div className="rounded-lg border border-black/8 dark:border-white/[.145]">
      <div className="border-b border-black/8 px-4 py-3 text-lg font-semibold text-black dark:border-white/[.145] dark:text-zinc-50">
        {title}
      </div>
      <div className="flex flex-col gap-6 px-4 py-6">{children}</div>
    </div>
  </section>
)

const SubHeading = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">{children}</h3>
)

// Mock data standing in for a creation draft from the API
const GALLERY_DRAFT_MESSAGES = [
  { role: "user" as const, text: "" },
  { role: "assistant" as const, text: "I found **Acme Rockets** with two departments, Sales and Support. What's Ivy's email?" },
  { role: "assistant" as const, text: "", streaming: true },
]
const GALLERY_DRAFT_FILES = [
  { key: 1, name: "org-chart.pdf", status: "ready" as const, file: { id: 1, fileName: "org-chart.pdf", mimeType: "application/pdf", size: 1200, status: "READY" as const, durationSeconds: null, creationTimestamp: "2026-11-09T10:00:00Z" } },
  { key: 2, name: "kickoff.m4a", status: "uploading" as const },
]
const GALLERY_PROPOSAL: OrganizationProposal = {
  name: "Acme Rockets",
  description: "Builds small rockets",
  departments: [{ name: "Sales", description: "" }, { name: "Support", description: "" }],
  people: [
    { name: "Ivy", email: "ivy@acme.test", role: "ADMIN", departments: ["Sales"] },
    { name: "Nat", email: null, role: "MEMBER", departments: ["Support"] },
  ],
  projects: [{ name: "Launch", description: "", completed: false, leadDepartment: "Sales", startDate: null, endDate: null, members: ["ivy@acme.test"] }],
}

export const UIKitGallery = () => {
  const [selectValue, setSelectValue] = useState<string | undefined>(undefined)
  const [followers, setFollowers] = useState({ personIds: [1, 2], departmentIds: [3] })
  const [radioValue, setRadioValue] = useState("a")
  const [organizationId, setOrganizationId] = useState(1)
  const [proposal, setProposal] = useState(GALLERY_PROPOSAL)
  const [invite, setInvite] = useState<string[]>([])
  const [searchValue, setSearchValue] = useState("")
  const [dateValue, setDateValue] = useState("2026-11-02")
  const [queueTab, setQueueTab] = useState("open")
  const [recentTab, setRecentTab] = useState("all")
  const [markdownValue, setMarkdownValue] = useState(
    "## Getting started\n\nWrite **Markdown** here, then switch to _Preview_.\n\n- Lists\n- [Links](https://example.com)",
  )
  // Size is kept on close, so the panel doesn't resize during its exit animation.
  const [treeSelection, setTreeSelection] = useState("security")
  const [modal, setModal] = useState<{ open: boolean, size: ModalSize }>({ open: false, size: "md" })
  const [drawer, setDrawer] = useState<{ open: boolean, size: DrawerSize }>({ open: false, size: "md" })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [linkArticleOpen, setLinkArticleOpen] = useState(false)
  const [addProjectMembersOpen, setAddProjectMembersOpen] = useState(false)
  const [multiValues, setMultiValues] = useState<string[]>(["ada"])
  const [creatableValues, setCreatableValues] = useState<string[]>(["billing"])
  const [switchOn, setSwitchOn] = useState(true)
  const [themeDark, setThemeDark] = useState(true)
  const [galleryEmails, setGalleryEmails] = useState(["ada@example.com", "grace@other.example", "not-an-email"])
  const [weekdays, setWeekdays] = useState<Weekday[]>([1, 2, 3, 4, 5])
  const [inlineGroup, setInlineGroup] = useState<string | undefined>("desk")
  const [audience, setAudience] = useState<"internal" | "public">("internal")
  const [ticketAudience, setTicketAudience] = useState<"internal" | "external">("internal")
  const [cardValue, setCardValue] = useState("request")
  const [favorite, setFavorite] = useState(false)
  const [ticketBody, setTicketBody] = useState("")
  const [galleryFiles, setGalleryFiles] = useState<File[]>([])
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const closeModal = () => setModal((current) => ({ ...current, open: false }))
  const closeDrawer = () => setDrawer((current) => ({ ...current, open: false }))

  return (
    <div className="min-h-full px-10 py-11 pr-9">
      <h1 className="mb-8 text-2xl font-semibold text-black dark:text-zinc-50">UI Kit</h1>

      <Section title="Buttons">
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="primary" size="sm">Primary SM</Button>
          <Button variant="primary" size="md">Primary MD</Button>
          <Button variant="primary" size="lg">Primary LG</Button>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
        </div>

        <SubHeading>Disabled</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="primary" disabled>Primary</Button>
          <Button variant="secondary" disabled>Secondary</Button>
          <Button variant="danger" disabled>Danger</Button>
          <Button variant="ghost" disabled>Ghost</Button>
        </div>

        <SubHeading>Loading</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="primary" loading>Primary</Button>
          <Button variant="secondary" loading>Secondary</Button>
          <Button variant="danger" loading>Danger</Button>
        </div>

        <SubHeading>With icon</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="primary" icon={Check}>Confirm</Button>
          <Button variant="secondary" icon={ArrowRight} iconPosition="right">Next</Button>
          <Button variant="danger" icon={Trash2}>Delete</Button>
        </div>

        <SubHeading>Square (icon-only)</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="primary" square icon={Check} size="sm" />
          <Button variant="secondary" square icon={Check} size="md" />
          <Button variant="ghost" square icon={Trash2} size="lg" />
        </div>

        <SubHeading>Share (copies the page link)</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <ShareButton href="/ui-kit" />
        </div>
      </Section>

      <Section title="Alvy orb">
        <div className="flex flex-wrap items-center gap-4 rounded-lg bg-black p-4">
          <AlvyOrb state="idle" />
          <AlvyOrb state="thinking" />
          <AlvyOrb state="done" />
          <AlvyOrb state="still" />
        </div>
      </Section>

      <Section title="Input">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          <Input id="input-sm" size="sm" label="Small" placeholder="Small input" />
          <Input id="input-md" size="md" label="Medium" placeholder="Medium input" />
          <Input id="input-lg" size="lg" label="Large" placeholder="Large input" />
          <Input id="input-required" label="Required" required placeholder="Required input" />
          <Input
            id="input-description"
            label="With description"
            description="Extra context shown below the label."
            placeholder="Type something"
          />
          <Input
            id="input-caption"
            label="With caption"
            caption="Helper text shown below the input."
            placeholder="Type something"
          />
          <Input id="input-error" label="With error" error="This field is required." placeholder="Type something" />
          <Input id="input-disabled" label="Disabled" disabled placeholder="Can't type here" defaultValue="Some value" />
          <Input id="input-prepend" label="With prepend" prepend={<Check size={16} />} placeholder="Prepend icon" />
          <Input id="input-append" label="With append" append={<Check size={16} />} placeholder="Append icon" />
        </div>

        <SubHeading>Inline (reads as text until hovered or focused)</SubHeading>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          <Input id="input-inline" variant="inline" size="sm" label="Inline" defaultValue="12 laptops for the new support hires" />
          <Input id="input-inline-empty" variant="inline" size="sm" label="Inline, empty" placeholder="Add a task and press Enter" />
          <Input id="input-inline-error" variant="inline" size="sm" label="Inline with error" error="Enter a number." defaultValue="abc" />
        </div>
      </Section>

      <Section title="Date input">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          <DateInput id="date-default" label="Default" value={dateValue} onChange={setDateValue} />
          <DateInput id="date-empty" label="Empty" value="" onChange={() => undefined} />
          <DateInput id="date-error" label="With error" error="The end can't be before the start." value={dateValue} onChange={setDateValue} />
          <DateInput id="date-disabled" label="Disabled" disabled value={dateValue} onChange={setDateValue} />
        </div>
      </Section>

      <Section title="Textarea">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          <Textarea id="textarea-default" label="Default" placeholder="Type a longer message…" />
          <Textarea id="textarea-counter" label="With character counter" maxLength={140} placeholder="Max 140 characters" />
          <Textarea id="textarea-error" label="With error" error="This field is required." placeholder="Type something" />
          <Textarea id="textarea-disabled" label="Disabled" disabled defaultValue="Can't edit this" />
          <Textarea id="textarea-not-resizable" label="Not resizable" resizable={false} placeholder="Fixed size" />
          <Textarea id="textarea-inline" variant="inline" label="Inline" rows={2} resizable={false} defaultValue="Twelve people start on the 1st. Standard support configuration, 16 GB." />
        </div>
      </Section>

      <Section title="Markdown editor">
        <MarkdownEditor
          id="markdown-editor-default"
          label="Content"
          value={markdownValue}
          onChange={setMarkdownValue}
          className="min-h-48"
        />
        <SubHeading>With error</SubHeading>
        <MarkdownEditor
          id="markdown-editor-error"
          label="Content"
          required
          value=""
          onChange={() => {}}
          error="This field is required."
        />
      </Section>

      <Section title="Creation draft chat">
        <CreationDraftChat
          className="h-96"
          heading="Let’s set up your organization"
          intro="Share files to start."
          messages={GALLERY_DRAFT_MESSAGES}
          files={GALLERY_DRAFT_FILES}
          unsentFiles={1}
          rejected={0}
          answering
          uploading
          failure={null}
          onSend={() => {}}
          onAddFiles={() => {}}
          onRemoveFile={() => {}}
        />
        <SubHeading>Empty, with a failure</SubHeading>
        <CreationDraftChat className="h-[28rem]" heading="Let’s set up your organization" intro="Share files to start." suggestions={[{ key: "upload", label: "Upload files", icon: Upload, attach: true }, { key: "describe", label: "No files: I’ll describe it", icon: MessageSquareText, fill: "My organization is called …" }]} messages={[]} files={[]} unsentFiles={0} rejected={2} answering={false} uploading={false} failure="unavailable" onSend={() => {}} onAddFiles={() => {}} onRemoveFile={() => {}} />
      </Section>

      <Section title="Organization proposal editor">
        <OrganizationProposalEditor proposal={proposal} onChange={setProposal} invite={invite} onInviteChange={setInvite} showErrors={false} />
      </Section>

      <Section title="Mention menu">
        <div className="relative mt-48 w-64">
          <MentionMenu id="mention-menu-default" people={GALLERY_MENTION_PEOPLE} onPick={() => {}} />
          <Input id="mention-menu-field" label="Message" value="@ma" onChange={() => {}} />
        </div>
      </Section>

      <Section title="Message attachments">
        <SubHeading>Sent (download on click)</SubHeading>
        <MessageAttachments attachments={GALLERY_ATTACHMENTS} />
        <SubHeading>While composing (removable)</SubHeading>
        <MessageAttachments attachments={GALLERY_ATTACHMENTS} onRemove={() => {}} />
      </Section>

      <Section title="Tree view">
        <div className="w-64 rounded-lg border border-black/8 p-2 dark:border-white/[.145]">
          <TreeView
            label="Folders"
            nodes={GALLERY_TREE}
            selectedId={treeSelection}
            onSelect={setTreeSelection}
          />
        </div>
      </Section>

      <Section title="Menu">
        <div className="flex flex-wrap items-center gap-4">
          <Menu
            id="menu-new"
            trigger={{ size: "sm", icon: Plus, children: "New" }}
            items={[
              { id: "folder", label: "Folder", icon: Folder, onSelect: () => {} },
              { id: "disabled", label: "Disabled", disabled: true, onSelect: () => {} },
            ]}
          />
          <Menu
            id="menu-actions"
            align="end"
            trigger={{ variant: "ghost", size: "sm", square: true, icon: MoreHorizontal, "aria-label": "Actions" }}
            items={[
              { id: "rename", label: "Rename", icon: Pencil, onSelect: () => {} },
              { id: "delete", label: "Delete", icon: Trash2, danger: true, onSelect: () => {} },
            ]}
          />
        </div>
      </Section>

      <Section title="Searchable filter chip">
        <SearchableFilterChip
          id="searchable-filter-chip"
          label="Project: all"
          searchPlaceholder="Search projects"
          allItem={{ id: "all", label: "Project: all", onSelect: () => {} }}
          items={["Apollo", "Atlas", "Borealis", "Website redesign"].map((name) => ({ id: name, label: name, onSelect: () => {} }))}
        />
      </Section>

      <Section title="Modal">
        <div className="flex flex-wrap items-end gap-4">
          {(["sm", "md", "lg"] as const).map((size) => (
            <Button key={size} variant="secondary" onClick={() => setModal({ open: true, size })}>
              Open {size.toUpperCase()}
            </Button>
          ))}
        </div>
        <Modal
          open={modal.open}
          onClose={closeModal}
          size={modal.size}
          title="Invite a teammate"
          description="They'll get an email with a link to join."
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button icon={Check} onClick={closeModal}>Send invite</Button>
            </>
          }
        >
          <Input id="modal-email" label="Email" type="email" placeholder="name@company.com" />
        </Modal>

        <SubHeading>Confirm (danger)</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="secondary" onClick={() => setConfirmOpen(true)}>Open confirm</Button>
        </div>
        <ConfirmModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => setConfirmOpen(false)}
          title="Remove Marco Rossi from the organization?"
          confirmLabel="Remove"
          confirmIcon={Trash2}
          variant="danger"
          error="Something went wrong. Try again."
        >
          <p>They lose every department membership in this organization. Their account stays.</p>
        </ConfirmModal>
      </Section>

      <Section title="Drawer">
        <div className="flex flex-wrap items-end gap-4">
          {(["md", "lg"] as const).map((size) => (
            <Button key={size} variant="secondary" onClick={() => setDrawer({ open: true, size })}>
              Open {size.toUpperCase()}
            </Button>
          ))}
        </div>
        <Drawer
          open={drawer.open}
          onClose={closeDrawer}
          size={drawer.size}
          title="Edit article"
          footer={
            <>
              <Button variant="secondary" onClick={closeDrawer}>Cancel</Button>
              <Button icon={Check} onClick={closeDrawer}>Save</Button>
            </>
          }
        >
          <MarkdownEditor
            id="drawer-markdown"
            label="Content"
            value={markdownValue}
            onChange={setMarkdownValue}
            className="min-h-[60dvh]"
          />
        </Drawer>
      </Section>

      <Section title="Checkbox">
        <div className="flex flex-col gap-4">
          <Checkbox id="checkbox-default" label="Default checkbox" />
          <Checkbox id="checkbox-checked" label="Checked by default" defaultChecked />
          <Checkbox id="checkbox-caption" label="With caption" caption="Helper text below the checkbox." />
          <Checkbox id="checkbox-error" label="With error" error="You must accept this." />
          <Checkbox id="checkbox-disabled" label="Disabled" disabled />
          <Checkbox id="checkbox-disabled-checked" label="Disabled, checked" disabled defaultChecked />
        </div>
      </Section>

      <Section title="Radio">
        <SubHeading>Standalone</SubHeading>
        <div className="flex flex-col gap-4">
          <Radio id="radio-default" name="radio-standalone" label="Default radio" />
          <Radio id="radio-error" name="radio-standalone-error" label="With error" error="Please select an option." />
          <Radio id="radio-disabled" name="radio-standalone-disabled" label="Disabled" disabled />
        </div>

        <SubHeading>Radio group</SubHeading>
        <RadioGroup
          name="radio-group"
          label="Pick one"
          value={radioValue}
          onChange={setRadioValue}
          items={[
            { value: "a", label: "Option A" },
            { value: "b", label: "Option B", caption: "With a caption" },
            { value: "c", label: "Option C (disabled)", disabled: true },
          ]}
        />

        <SubHeading>Radio cards</SubHeading>
        <RadioCardGroup
          name="radio-cards"
          label="Type"
          value={cardValue}
          onChange={setCardValue}
          items={[
            { value: "problem", label: "Problem", caption: "Something isn't working" },
            { value: "request", label: "Service request", caption: "You need something" },
            { value: "question", label: "Question (disabled)", caption: "You need some information", disabled: true },
          ]}
        />
      </Section>

      <Section title="Select">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          <Select
            id="select-default"
            label="Default"
            placeholder="Select a role…"
            value={selectValue}
            onChange={setSelectValue}
            options={[
              { value: "admin", label: "Admin" },
              { value: "member", label: "Member" },
            ]}
          />
          <Select
            id="select-subtitle"
            label="With subtitles"
            showSelectedSubtitle
            options={[
              { value: "admin", label: "Admin", subtitle: "Full access" },
              { value: "member", label: "Member", subtitle: "Limited access" },
            ]}
          />
          <Select
            id="select-searchable"
            label="Searchable"
            searchable
            placeholder="Search a department…"
            options={[
              { value: "support", label: "Support" },
              { value: "development", label: "Development" },
              { value: "operations", label: "Operations" },
              { value: "sales", label: "Sales" },
            ]}
          />
          <Select
            id="select-error"
            label="With error"
            error="Please select an option."
            options={[{ value: "a", label: "Option A" }]}
          />
          <Select
            id="select-disabled"
            label="Disabled"
            disabled
            value="admin"
            options={[{ value: "admin", label: "Admin" }]}
          />
          <Select
            id="select-disabled-option"
            label="With a disabled option"
            options={[
              { value: "a", label: "Available" },
              { value: "b", label: "Unavailable", disabled: true },
            ]}
          />
          <Select
            id="select-inline"
            variant="inline"
            size="sm"
            label="Inline"
            value={inlineGroup}
            onChange={setInlineGroup}
            options={[
              { value: "desk", label: "Service desk" },
              { value: "network", label: "Network" },
            ]}
          />
          <Select id="select-inline-disabled" variant="inline" size="sm" label="Inline, disabled" disabled value="sr" options={[{ value: "sr", label: "Service request" }]} />
        </div>
      </Section>

      <Section title="Segmented control">
        <SegmentedControl
          label="Who sees this comment"
          value={audience}
          onChange={setAudience}
          items={[
            { value: "internal", label: "Internal" },
            { value: "public", label: "To requester" },
          ]}
        />

        <SubHeading>Large, with icons</SubHeading>
        <div className="flex max-w-lg flex-col gap-2">
          <SegmentedControl
            label="Who is it for"
            size="lg"
            value={ticketAudience}
            onChange={setTicketAudience}
            items={[
              { value: "internal", label: "Internal", icon: Lock },
              { value: "external", label: "External", icon: Globe },
            ]}
          />
          <Callout tone={ticketAudience === "external" ? "warning" : "accent"}>
            {ticketAudience === "internal" ? "A request between colleagues" : "A request from a customer, who sees it too"}
          </Callout>
        </div>
      </Section>

      <Section title="Form building blocks">
        <div className="flex flex-col gap-6">
          <SubHeading>Option chips · favorite</SubHeading>
          <div className="flex flex-wrap items-center gap-1.5">
            <OptionChip icon={ticketAudience === "internal" ? Lock : Globe} onClick={() => setTicketAudience((current) => (current === "internal" ? "external" : "internal"))}>
              {ticketAudience === "internal" ? "Internal" : "External"}
            </OptionChip>
            <OptionChip swatch="#2F9E44">Service request</OptionChip>
            <FavoriteButton active={favorite} onToggle={() => setFavorite((current) => !current)} />
          </div>

          <SubHeading>Rich text input</SubHeading>
          <RichTextInput id="gallery-rich-text" value={ticketBody} onChange={setTicketBody} placeholder="Describe what you need" />

          <SubHeading>Followers field</SubHeading>
          <FollowersField
            id="gallery-followers"
            department={{ id: 1, name: "Development" }}
            people={[
              { id: 1, name: "Marco Rossi", departments: [{ id: 1, name: "Development" }] },
              { id: 2, name: "Sara Conti", departments: [{ id: 2, name: "Support" }] },
              { id: 3, name: "Anna Lodi", departments: [{ id: 1, name: "Development" }] },
              { id: 4, name: "Tom Keller", departments: [{ id: 3, name: "Operations" }] },
            ]}
            value={followers}
            onChange={setFollowers}
          />

          <SubHeading>Followers avatars</SubHeading>
          <FollowersAvatars
            id="gallery-followers-avatars"
            department={{ id: 1, name: "Development" }}
            people={[
              { id: 1, name: "Marco Rossi", departments: [{ id: 1, name: "Development" }] },
              { id: 2, name: "Sara Conti", departments: [{ id: 2, name: "Support" }] },
              { id: 3, name: "Anna Lodi", departments: [{ id: 1, name: "Development" }] },
              { id: 4, name: "Tom Keller", departments: [{ id: 3, name: "Operations" }] },
            ]}
            value={followers}
            onChange={setFollowers}
          />

          <SubHeading>Person chip · dashed add buttons</SubHeading>
          <div className="flex flex-wrap items-center gap-2.5">
            <PersonChip name="Giulia Sarti" label="Giulia Sarti (you)" />
            <DashedAddButton>Add person</DashedAddButton>
            <DashedAddButton size="sm">Label</DashedAddButton>
          </div>

          <SubHeading>AI badge</SubHeading>
          <div className="flex flex-wrap items-center gap-2">
            <AiBadge>Form + AI Assistant</AiBadge>
            <AiBadge size="sm">Data filled by AI</AiBadge>
          </div>

          <SubHeading>File drop zone</SubHeading>
          <FileDropZone
            id="gallery-files"
            files={galleryFiles}
            onAdd={(added) => setGalleryFiles((current) => [...current, ...added])}
            onRemove={(index) => setGalleryFiles((current) => current.filter((_, at) => at !== index))}
          />
        </div>
      </Section>

      <Section title="Switch">
        <div className="flex max-w-md flex-col gap-5">
          <Switch checked={switchOn} onChange={setSwitchOn} label="Accept tickets from customers" />
          <Switch
            checked={switchOn}
            onChange={setSwitchOn}
            label="With description"
            description="When off, the page shows a message instead of the form."
          />
          <Switch checked={false} onChange={() => {}} label="Disabled" disabled />
        </div>
      </Section>

      <Section title="Theme toggle">
        <ThemeToggle dark={themeDark} onChange={setThemeDark} />
      </Section>

      <Section title="Email list">
        <div className="max-w-lg">
          <EmailListInput
            id="email-list-default"
            label="Email addresses"
            values={galleryEmails}
            onChange={setGalleryEmails}
            isWarning={(email) => !email.endsWith("@example.com")}
            caption="Outside example.com in orange, invalid in red."
          />
        </div>
      </Section>

      <Section title="Weekday picker">
        <WeekdayPicker value={weekdays} onChange={setWeekdays} />

        <SubHeading>Week starting on Sunday</SubHeading>
        <WeekdayPicker value={weekdays} onChange={setWeekdays} firstDay={7} />
      </Section>

      <Section title="Multi-select (searchable)">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          <MultiSelectSearchable
            id="multi-select-default"
            label="Default"
            values={multiValues}
            onChange={setMultiValues}
            options={GALLERY_PEOPLE}
          />
          <MultiSelectSearchable
            id="multi-select-creatable"
            label="Creatable"
            values={creatableValues}
            onChange={setCreatableValues}
            options={GALLERY_LABELS}
            creatable
          />
          <MultiSelectSearchable
            id="multi-select-error"
            label="With error"
            error="Pick at least one person."
            values={[]}
            onChange={() => {}}
            options={GALLERY_PEOPLE}
          />
          <MultiSelectSearchable
            id="multi-select-disabled"
            label="Disabled"
            disabled
            values={["grace"]}
            onChange={() => {}}
            options={GALLERY_PEOPLE}
          />
        </div>
      </Section>

      <Section title="Search bar">
        <SubHeading>With keyboard shortcut</SubHeading>
        <div className="max-w-[480px]">
          <SearchBar
            id="search-bar-shortcut"
            placeholder="Cerca ticket, clienti, contratti, articoli..."
          />
        </div>

        <SubHeading>Without keyboard shortcut</SubHeading>
        <div className="max-w-[480px]">
          <SearchBar id="search-bar-plain" placeholder="Search..." shortcut={false} />
        </div>

        <SubHeading>Controlled, with label</SubHeading>
        <div className="max-w-[480px]">
          <SearchBar
            id="search-bar-controlled"
            label="Search"
            placeholder="Search..."
            value={searchValue}
            onChange={setSearchValue}
          />
        </div>
      </Section>

      <Section title="Assistant panel">
        <div className="max-w-[330px]">
          <AssistantPanel
            suggestions={[
              { id: "urgent", label: "Summarise today's urgent tickets" },
              { id: "sla", label: "Who is at risk of breaching SLA" },
            ]}
            onAsk={() => {}}
            members={["MF", "GF"]}
            intro={<p>I answer in seconds from your department&apos;s knowledge base.</p>}
            footnote="6 tools connected · I ask before anything sensitive"
          />
        </div>
      </Section>

      <Section title="Filter tabs">
        <FilterTabs
          label="Gallery filter tabs"
          value={queueTab}
          onChange={setQueueTab}
          items={[
            { value: "routed", label: "Routed to you", count: 3 },
            { value: "open", label: "Open", count: 10 },
            { value: "waiting", label: "Waiting", count: 3 },
            { value: "all", label: "All", count: 15 },
          ]}
        />
      </Section>

      <Section title="Chip">
        <div className="flex flex-wrap items-center gap-3">
          <Chip>Billing</Chip>
          <Chip meta="92%">API integrations</Chip>
          <Chip tone="warning" meta="58%">Product bug</Chip>
          <Chip tone="accent">Enterprise</Chip>
          <Chip tone="solid">New</Chip>
        </div>
        <SubHeading>Department chip</SubHeading>
        <div className="flex flex-wrap items-center gap-3">
          <DepartmentChip department={{ id: 1, name: "Support" }} />
          <DepartmentChip department={{ id: 2, name: "Development" }} />
          <DepartmentChip department={{ id: 3, name: "Operations" }} />
        </div>
      </Section>

      <Section title="Status dot">
        <div className="flex flex-wrap items-center gap-4">
          <StatusDot tone="accent">Open</StatusDot>
          <StatusDot tone="muted">Waiting on customer</StatusDot>
          <StatusDot tone="success">Resolved</StatusDot>
          <StatusDot shape="square" tone="danger">Urgent</StatusDot>
          <StatusDot shape="square" tone="warning">High</StatusDot>
          <StatusDot shape="square" tone="muted">Medium</StatusDot>
        </div>
      </Section>

      <Section title="Stat card">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Assigned to me" value={15} delta="+3" footnote="vs yesterday" />
          <StatCard label="Resolved today" value={9} delta="-2" deltaTone="negative" footnote="vs shift average" />
          <StatCard
            label="SLA at risk"
            value={3}
            tone="danger"
            icon={<CircleAlert className="size-3.5 shrink-0" />}
            footnoteTone="danger"
            footnote="first breach in 23m"
          />
          <StatCard label="Awaiting reply" value={0} loading />
        </div>
      </Section>

      <Section title="Count tile">
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <CountTile value={8} label="members from 3 departments" />
          <CountTile value={2} label="Support admins, inherited" />
          <CountTile value={2} label="org admins, inherited" />
          <CountTile value={12} label="Support people who can't see it" />
        </div>
      </Section>

      <Section title="Linked article row">
        <ul className="divide-y divide-black/8 dark:divide-white/[.145]">
          {GALLERY_KNOWLEDGE.map(({ item, departmentName }) => (
            <li key={item.id}>
              <LinkedArticleRow item={item} departmentName={departmentName} action={<Button variant="ghost" size="sm" square icon={X} aria-label="Unlink" />} />
            </li>
          ))}
        </ul>
        <SubHeading>Link article modal</SubHeading>
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="secondary" icon={Plus} onClick={() => setLinkArticleOpen(true)}>Link article</Button>
        </div>
        <LinkArticleModal
          open={linkArticleOpen}
          onClose={() => setLinkArticleOpen(false)}
          organizationId={0}
          linkedIds={new Set()}
          departmentNames={new Map()}
          onLink={() => setLinkArticleOpen(false)}
        />
      </Section>

      <Section title="Add project members modal">
        <div className="flex flex-wrap items-end gap-4">
          <Button variant="secondary" icon={Plus} onClick={() => setAddProjectMembersOpen(true)}>Add members</Button>
        </div>
        <AddProjectMembersModal
          open={addProjectMembersOpen}
          onClose={() => setAddProjectMembersOpen(false)}
          candidates={MOCK_PEOPLE.map((person) => ({ ...person, departments: [person.department] }))}
          departments={[...new Map(MOCK_PEOPLE.map(({ department }) => [department.id, department])).values()]}
          defaultRole="MEMBER"
          onAdd={() => setAddProjectMembersOpen(false)}
        />
      </Section>

      <Section title="Project audience cards">
        <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
          <SupervisionCard audience={mockProjectAudience([], 1)} />
          <WhoSeesItCard audience={mockProjectAudience([], 1)} />
        </div>
      </Section>

      <Section title="Consequence card">
        <ConsequenceCard
          title="What happens when you archive X200 rollout"
          items={[
            { id: "issues", tone: "kept", content: "36 issues go back to their home department. Their history stays." },
            { id: "open", tone: "lost", content: "12 open issues stay open." },
            { id: "restore", tone: "kept", content: "Org admins can restore the project for 90 days." },
          ]}
          footer={
            <>
              <Button variant="secondary" size="sm">Cancel</Button>
              <Button variant="danger" size="sm">Archive X200 rollout</Button>
            </>
          }
        />
      </Section>

      <Section title="Record panel">
        <SubHeading>One column, four rows then &quot;Show more&quot;</SubHeading>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <RecordPanel
            title="Recently visited"
            panelId="gallery-record-panel"
            items={GALLERY_RECORD_ITEMS}
            action={<Button variant="secondary" size="sm">All tickets</Button>}
          />
          <RecordPanel title="Needs your attention" items={GALLERY_RECORD_ITEMS.slice(0, 3)} />
        </div>

        <SubHeading>Two columns</SubHeading>
        <RecordPanel title="Recently visited" columns={2} maxVisible={4} items={GALLERY_RECORD_ITEMS} />

        <SubHeading>With tabs</SubHeading>
        <RecordPanel
          title="Recently visited"
          panelId="gallery-record-tabs-panel"
          items={GALLERY_RECORD_ITEMS.slice(0, 2)}
          tabs={
            <FilterTabs
              label="Gallery record filter"
              value={recentTab}
              onChange={setRecentTab}
              controls="gallery-record-tabs-panel"
              items={[
                { value: "all", label: "All", count: 5 },
                { value: "ticket", label: "Tickets", count: 2 },
                { value: "customer", label: "Customers", count: 1 },
              ]}
            />
          }
        />

        <SubHeading>Empty</SubHeading>
        <RecordPanel title="Recently visited" items={[]} />

        <SubHeading>Loading</SubHeading>
        <RecordPanel title="Recently visited" items={[]} loading />
      </Section>

      <Section title="Avatar">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name="Ada Lovelace" />
          <Avatar name="Alan Turing" size="md" />
          <Avatar name="Grace Hopper" size="md" />
          <AvatarStack names={["Ada Lovelace", "Grace Hopper", "Alan Turing"]} />
        </div>
      </Section>

      <Section title="Toast">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => showToast("#24 added to favourites")}>
            Show a toast
          </Button>
          <Button variant="secondary" onClick={() => showToast("3 issues updated", { label: "Undo", onAction: () => {} })}>
            Show a toast with an action
          </Button>
        </div>
        <Toast toast={toast} onDismiss={dismissToast} />
      </Section>

      <Section title="Welcome banner">
        <SubHeading>Loaded</SubHeading>
        <WelcomeBanner userName="Markis" organizationName="Renella" />

        <SubHeading>Loading</SubHeading>
        <WelcomeBanner loading />

        <SubHeading>Without names</SubHeading>
        <WelcomeBanner />
      </Section>

      <Section title="Organization switcher">
        <SubHeading>Multiple organizations</SubHeading>
        <div className="w-60">
          <OrganizationSwitcher
            id="organization-switcher-multiple"
            organizations={GALLERY_ORGANIZATIONS}
            value={organizationId}
            onChange={setOrganizationId}
          />
        </div>

        <SubHeading>Single organization</SubHeading>
        <div className="w-60">
          <OrganizationSwitcher
            id="organization-switcher-single"
            organizations={GALLERY_ORGANIZATIONS.slice(0, 1)}
            value={1}
            onChange={() => {}}
          />
        </div>

        <SubHeading>No organization</SubHeading>
        <div className="w-60">
          <OrganizationSwitcher
            id="organization-switcher-empty"
            organizations={[]}
            value={null}
            onChange={() => {}}
          />
        </div>

        <SubHeading>Collapsed</SubHeading>
        <OrganizationSwitcher
          id="organization-switcher-collapsed"
          organizations={GALLERY_ORGANIZATIONS}
          value={organizationId}
          onChange={setOrganizationId}
          collapsed
        />
      </Section>
    </div>
  )
}

