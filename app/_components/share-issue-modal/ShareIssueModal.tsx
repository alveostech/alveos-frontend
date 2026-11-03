"use client"

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react"
import Link from "next/link"
import { Check, Eye, Folder, Link2, Search, User } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { DepartmentChip } from "@/app/_components/department-chip/DepartmentChip"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { issueHref } from "@/app/_components/issue-detail/IssueQuickView"
import type { IssueDetail, PersonRef } from "@/app/_lib/issues/types"
import type { IssueShareCandidateSchema } from "@/sdk/api"
import client from "@/sdk/client"

// MOCK: stand in for what the API doesn't say yet: a person's department, who shared the issue and
// when, and which project member would show up in the search.
const MOCK_DEPARTMENTS = [
  { id: 1, name: "Operations" },
  { id: 2, name: "Development" },
  { id: 3, name: "Support" },
]
const MOCK_SHARED_BY = "Jane C."
const MOCK_PROJECT_MEMBER = { id: -1, name: "Antonio G.", email: "antonio@acme.example" }

const mockDepartmentOf = (personId: number) => MOCK_DEPARTMENTS[personId % MOCK_DEPARTMENTS.length]

const COPIED_FOR_MS = 2000

const SECTION_TITLE_CLASSES = "text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400"
const ROW_DETAIL_CLASSES = "truncate text-xs text-zinc-500 dark:text-zinc-400"

type AccessRowProps = {
  /** An avatar or an icon tile. */
  lead: ReactNode
  title: string
  detail: string
  action?: ReactNode
}

const AccessRow = ({ lead, title, detail, action }: AccessRowProps) => (
  <li className="flex items-center gap-3">
    {lead}
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm text-black dark:text-zinc-50">{title}</p>
      <p className={ROW_DETAIL_CLASSES}>{detail}</p>
    </div>
    {action}
  </li>
)

const IconTile = ({ icon: Icon }: { icon: typeof Folder }) => (
  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-black/[.04] text-zinc-600 dark:bg-white/[.06] dark:text-zinc-300">
    <Icon aria-hidden size={16} />
  </span>
)

type ShareIssueModalProps = {
  open: boolean
  onClose: () => void
  issue: IssueDetail
  /** Someone was added or removed. */
  onChange: () => void
}

/**
 * Who outside an issue's department can see it, and who else already does.
 * Adding or removing someone saves at once. Give it a new `key` per opening.
 */
export const ShareIssueModal = ({ open, onClose, issue, onChange }: ShareIssueModalProps) => {
  const t = useTranslations("shareIssueModal")
  const tSelect = useTranslations("select")
  const issueId = issue.id
  const [people, setPeople] = useState<PersonRef[]>(issue.visibility.sharedWith)
  const [sharedBefore] = useState(() => new Set(issue.visibility.sharedWith.map(({ id }) => id)))
  const [candidates, setCandidates] = useState<IssueShareCandidateSchema[]>([])
  const [query, setQuery] = useState("")
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const handler = { targetIssueId: issueId }

  // Who can still be added changes with each save.
  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false

    void client.issues
      .listIssueShareCandidates({ handler: { targetIssueId: issueId }, issueId })
      .then(({ status, data }) => {
        if (!cancelled) {
          setCandidates(status === 200 ? data : [])
          setFailed(status !== 200)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [open, issueId, people])

  useEffect(() => {
    if (!copied) {
      return
    }
    const timeout = setTimeout(() => setCopied(false), COPIED_FOR_MS)
    return () => clearTimeout(timeout)
  }, [copied])

  const apply = async(request: ReturnType<typeof client.issues.shareIssue>) => {
    setFailed(false)
    try {
      const { status, data } = await request
      if (status === 200) {
        setPeople(data.sharedWith.map(({ id, name }) => ({ id, name })))
        onChange()
        return
      }
    } catch {
      // handled below, like a refusal
    }
    setFailed(true)
  }

  const addPerson = (userId: number) => {
    setQuery("")
    void apply(client.issues.shareIssue({ handler, issueId, userId }))
  }

  const normalizedQuery = query.trim().toLowerCase()
  // From the start of the name, of the surname or of the email, not from the middle of a word.
  const matches = ({ name, email }: { name: string, email: string }) => {
    const normalizedName = name.toLowerCase()
    return normalizedName.startsWith(normalizedQuery)
      || normalizedName.includes(` ${normalizedQuery}`)
      || email.toLowerCase().startsWith(normalizedQuery)
  }
  const shownCandidates = normalizedQuery ? candidates.filter(matches) : []
  const shownProjectMember = normalizedQuery && issue.project && matches(MOCK_PROJECT_MEMBER) ? MOCK_PROJECT_MEMBER : null

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && shownCandidates[0]) {
      addPerson(shownCandidates[0].id)
    }
    // prevented so that the dialog stays open
    if (event.key === "Escape" && query) {
      event.preventDefault()
      setQuery("")
    }
  }

  const copyLink = () =>
    void navigator.clipboard.writeText(`${window.location.origin}${issueHref(issueId)}`).then(() => setCopied(true))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("subtitle", { title: issue.title, department: issue.department.name })}
      footer={
        <>
          <Button variant="secondary" icon={copied ? Check : Link2} onClick={copyLink}>
            {copied ? t("linkCopied") : t("copyLink")}
          </Button>
          <Button onClick={onClose}>{t("done")}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Input
            id="share-issue-person"
            autoComplete="off"
            aria-label={t("search")}
            placeholder={t("search")}
            prepend={<Search aria-hidden size={16} />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
          {normalizedQuery && (
            <ul className="max-h-52 overflow-auto rounded-lg border border-black/8 p-1.5 shadow-sm dark:border-white/[.145]">
              {shownCandidates.length === 0 && !shownProjectMember && (
                <li className="px-2.5 py-2 text-sm text-zinc-500">{tSelect("noResults")}</li>
              )}
              {shownCandidates.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => addPerson(person.id)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-md px-2.5 py-1.5 text-left outline-none hover:bg-black/5 focus-visible:bg-black/5 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                  >
                    <Avatar name={person.name} size="lg" decorative />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-black dark:text-zinc-50">{person.name}</span>
                      <span className={`block ${ROW_DETAIL_CLASSES}`}>{person.email}</span>
                    </span>
                    <DepartmentChip department={mockDepartmentOf(person.id)} />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("add")}</span>
                  </button>
                </li>
              ))}
              {shownProjectMember && (
                <li className="flex items-center gap-3 px-2.5 py-1.5 opacity-60">
                  <Avatar name={shownProjectMember.name} size="lg" decorative />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-black dark:text-zinc-50">{shownProjectMember.name}</span>
                    <span className={`block ${ROW_DETAIL_CLASSES}`}>{t("alreadyHasAccess")}</span>
                  </span>
                  <DepartmentChip department={issue.department} />
                </li>
              )}
            </ul>
          )}
        </div>

        {failed && <Callout tone="warning">{t("error")}</Callout>}
        <Callout tone="info" icon={Eye}>
          {t("notice", { department: issue.department.name })}
        </Callout>

        <section className="flex flex-col gap-3">
          <h3 className={SECTION_TITLE_CLASSES}>{t("sharedWith", { count: people.length })}</h3>
          {people.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("nobody")}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {people.map((person) => (
                <AccessRow
                  key={person.id}
                  lead={<Avatar name={person.name} size="lg" decorative />}
                  title={person.name}
                  detail={t(sharedBefore.has(person.id) ? "sharedByYesterday" : "sharedByToday", { name: MOCK_SHARED_BY })}
                  action={
                    <>
                      <DepartmentChip department={mockDepartmentOf(person.id)} />
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={t("remove", { name: person.name })}
                        title={t("remove", { name: person.name })}
                        onClick={() => void apply(client.issues.unshareIssue({ handler, issueId, userId: person.id }))}
                      >
                        {t("removeAction")}
                      </Button>
                    </>
                  }
                />
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3 border-t border-black/8 pt-5 dark:border-white/[.145]">
          <h3 className={SECTION_TITLE_CLASSES}>{t("alsoHasAccess")}</h3>
          <ul className="flex flex-col gap-3">
            {issue.project && (
              <AccessRow
                lead={<IconTile icon={Folder} />}
                title={issue.project.name}
                detail={t("projectMembers", { count: issue.visibility.projectMembers })}
                action={
                  <Link
                    href={`/dashboard/projects/${issue.project.id}/members`}
                    className="text-xs text-zinc-500 underline underline-offset-2 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    {t("view")}
                  </Link>
                }
              />
            )}
            <AccessRow
              lead={<IconTile icon={User} />}
              title={t("admins", { department: issue.department.name })}
              detail={t("always")}
            />
            {issue.requester.customer && (
              <AccessRow
                lead={<Avatar name={issue.requester.name} size="lg" decorative />}
                title={t("requester", { name: issue.requester.name })}
                detail={t("requesterAccess")}
              />
            )}
          </ul>
        </section>
      </div>
    </Modal>
  )
}
