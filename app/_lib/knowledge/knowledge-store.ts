import { useSyncExternalStore } from "react"
import type {
  KnowledgeFolder,
  KnowledgeItem,
  KnowledgeSpace,
} from "./types"

/*
 * In-memory stand-in for the knowledge base API, until the backend exists.
 * Module-level, so content survives navigation between the knowledge base
 * page and a department's knowledge tab — but not a page reload. Each
 * mutation mirrors a future endpoint; swap them for SDK calls later.
 */

export type KnowledgeState = {
  folders: KnowledgeFolder[]
  items: KnowledgeItem[]
}

type DistributiveOmit<T, K extends keyof T> = T extends unknown
  ? Omit<T, K>
  : never

export type NewKnowledgeFolder = Omit<KnowledgeFolder, "id" | "updatedAt">
export type NewKnowledgeItem = DistributiveOmit<KnowledgeItem, "id" | "updatedAt">

const EMPTY_STATE: KnowledgeState = { folders: [], items: [] }

let state = EMPTY_STATE
const listeners = new Set<() => void>()
const seededSpaces = new Set<string>()

const setState = (next: KnowledgeState) => {
  state = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useKnowledgeState = () =>
  useSyncExternalStore(subscribe, () => state, () => EMPTY_STATE)

const now = () => new Date().toISOString()

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

/** Every folder id under `folderId`, `folderId` included. */
export const descendantFolderIds = (
  folders: KnowledgeFolder[],
  folderId: string,
): Set<string> => {
  const ids = new Set([folderId])
  let grew = true
  while (grew) {
    grew = false
    for (const folder of folders) {
      if (folder.parentId && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id)
        grew = true
      }
    }
  }
  return ids
}

/** The folders from the space root down to `folderId`, both included. */
export const folderPath = (
  folders: KnowledgeFolder[],
  folderId: string | null,
): KnowledgeFolder[] => {
  const path: KnowledgeFolder[] = []
  let current = folders.find((folder) => folder.id === folderId)
  while (current) {
    path.unshift(current)
    current = folders.find((folder) => folder.id === current?.parentId)
  }
  return path
}

// Mock fixtures standing in for backend data — not translated.
const seedSpace = (
  organizationId: number,
  space: KnowledgeSpace,
  author: string,
): KnowledgeState => {
  const location = { organizationId, departmentId: space.departmentId }
  const folders: KnowledgeFolder[] = []
  const items: KnowledgeItem[] = []

  const folder = (name: string, parentId: string | null, age: number) => {
    const created = {
      ...location,
      id: crypto.randomUUID(),
      parentId,
      name,
      updatedAt: daysAgo(age),
    }
    folders.push(created)
    return created.id
  }

  const article = (
    folderId: string | null,
    title: string,
    content: string,
    age: number,
  ) =>
    items.push({
      ...location,
      id: crypto.randomUUID(),
      type: "article",
      folderId,
      title,
      content,
      author,
      updatedAt: daysAgo(age),
    })

  const document = (folderId: string | null, title: string, size: number, age: number) =>
    items.push({
      ...location,
      id: crypto.randomUUID(),
      type: "document",
      folderId,
      title,
      size,
      author,
      updatedAt: daysAgo(age),
    })

  const website = (folderId: string | null, title: string, url: string, age: number) =>
    items.push({
      ...location,
      id: crypto.randomUUID(),
      type: "website",
      folderId,
      title,
      url,
      author,
      updatedAt: daysAgo(age),
    })

  if (space.departmentId === null) {
    const company = folder("Company", null, 12)
    article(
      company,
      `About ${space.name}`,
      `# About ${space.name}\n\nWhat we do, who we serve, and how we work.\n\n## Values\n\n- **Customers first**\n- Ship small, ship often\n- Write things down`,
      12,
    )
    document(company, "company-handbook.pdf", 2_457_600, 20)
    const policies = folder("Policies", null, 8)
    const hr = folder("HR", policies, 8)
    article(
      hr,
      "Remote work policy",
      "## Remote work\n\nEveryone can work remotely up to **3 days a week**.\n\n| Day | Office |\n| --- | --- |\n| Tuesday | Required |\n| Thursday | Required |",
      8,
    )
    const security = folder("Security", policies, 5)
    document(security, "security-policy.pdf", 812_000, 5)
    website(null, "Product documentation", "https://example.com/docs", 2)
  } else {
    const runbooks = folder("Runbooks", null, 6)
    const incidents = folder("Incidents", runbooks, 3)
    article(
      incidents,
      "Incident response checklist",
      "## When an incident starts\n\n1. Open an incident channel\n2. Assign an incident lead\n3. Post a status update every **30 minutes**\n\n- [ ] Customer impact assessed\n- [ ] Postmortem scheduled",
      3,
    )
    article(runbooks, "Deploying a hotfix", "Branch from `main`, get one review, then deploy.", 6)
    const onboarding = folder("Onboarding", null, 15)
    article(
      onboarding,
      `Welcome to ${space.name}`,
      `# Welcome to ${space.name}\n\nStart here during your first week.`,
      15,
    )
    document(onboarding, "onboarding-slides.pdf", 5_120_000, 15)
    website(null, "Team wiki", "https://example.com/wiki", 1)
  }

  return { folders, items }
}

export const knowledgeStore = {
  /** Adds demo content to each space the first time it's shown. */
  seed: (organizationId: number, spaces: KnowledgeSpace[], author: string) => {
    const pending = spaces.filter(
      (space) => !seededSpaces.has(`${organizationId}:${space.departmentId}`),
    )
    if (pending.length === 0) {
      return
    }
    const seeded = pending.map((space) => {
      seededSpaces.add(`${organizationId}:${space.departmentId}`)
      return seedSpace(organizationId, space, author)
    })
    setState({
      folders: [...state.folders, ...seeded.flatMap((seed) => seed.folders)],
      items: [...state.items, ...seeded.flatMap((seed) => seed.items)],
    })
  },

  createFolder: (input: NewKnowledgeFolder): KnowledgeFolder => {
    const folder = { ...input, id: crypto.randomUUID(), updatedAt: now() }
    setState({ ...state, folders: [...state.folders, folder] })
    return folder
  },

  renameFolder: (folderId: string, name: string) => {
    setState({
      ...state,
      folders: state.folders.map((folder) =>
        folder.id === folderId ? { ...folder, name, updatedAt: now() } : folder,
      ),
    })
  },

  /** Deletes the folder together with everything inside it. */
  deleteFolder: (folderId: string) => {
    const ids = descendantFolderIds(state.folders, folderId)
    setState({
      folders: state.folders.filter((folder) => !ids.has(folder.id)),
      items: state.items.filter(
        (item) => item.folderId === null || !ids.has(item.folderId),
      ),
    })
  },

  createItem: (input: NewKnowledgeItem): KnowledgeItem => {
    const item = { ...input, id: crypto.randomUUID(), updatedAt: now() } as KnowledgeItem
    setState({ ...state, items: [...state.items, item] })
    return item
  },

  updateArticle: (itemId: string, values: { title: string, content: string }) => {
    setState({
      ...state,
      items: state.items.map((item) =>
        item.id === itemId && item.type === "article"
          ? { ...item, ...values, updatedAt: now() }
          : item,
      ),
    })
  },

  deleteItem: (itemId: string) => {
    setState({
      ...state,
      items: state.items.filter((item) => item.id !== itemId),
    })
  },
}
