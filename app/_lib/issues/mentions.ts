import type { Issue } from "./types"

/** The `@handles` that mention a person: first name and full name without spaces, e.g. `@giulia`, `@giuliasarti`. */
export const handlesOf = (name: string): string[] => {
  const normalized = name.toLowerCase().trim()
  if (!normalized) {
    return []
  }
  return [...new Set([`@${normalized.split(/\s+/)[0]}`, `@${normalized.replace(/\s+/g, "")}`])]
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const mentions = (text: string, handles: string[]) => {
  const lower = text.toLowerCase()
  return handles.some((handle) =>
    new RegExp(`${escapeRegExp(handle)}(?![\\p{L}\\p{N}])`, "u").test(lower),
  )
}

export const authorOf = (issue: Issue) => issue.createdBy

/** Whether `name` is mentioned in the description or in a comment. */
export const mentionsName = (issue: Issue, name: string) => {
  const handles = handlesOf(name)
  if (handles.length === 0) {
    return false
  }
  return (
    mentions(issue.body, handles) ||
    issue.activity.some((entry) => entry.kind === "comment" && mentions(entry.text, handles))
  )
}

export type MentionInfo = { who: string, at: number, text: string }

/** The latest place — a comment, else the description — where `name` is mentioned. */
export const latestMention = (issue: Issue, name: string): MentionInfo | null => {
  const handles = handlesOf(name)
  if (handles.length === 0) {
    return null
  }
  const comment = issue.activity
    .filter((entry) => entry.kind === "comment")
    .sort((a, b) => b.at - a.at)
    .find((entry) => entry.kind === "comment" && mentions(entry.text, handles))
  if (comment && comment.kind === "comment") {
    return { who: comment.who, at: comment.at, text: comment.text }
  }
  if (mentions(issue.body, handles)) {
    return { who: authorOf(issue), at: issue.createdAt, text: issue.body }
  }
  return null
}

/** Other issues whose description or comments cite `#id`. */
export const citingIssues = (issue: Issue, issues: Issue[]) => {
  const pattern = new RegExp(`#${issue.id}(?![0-9])`)
  return issues.filter(
    (other) =>
      other.id !== issue.id &&
      (pattern.test(other.body) ||
        other.activity.some((entry) => entry.kind === "comment" && pattern.test(entry.text))),
  )
}

export type RichTextPart =
  | { kind: "text", text: string }
  | { kind: "mention", handle: string }
  | { kind: "ref", id: number, text: string }

/** Splits plain text into text, `@mention` and `#123` parts for rendering. */
export const richTextParts = (text: string): RichTextPart[] => {
  const parts: RichTextPart[] = []
  let last = 0
  for (const match of text.matchAll(/@[\p{L}][\p{L}\p{N}_.-]*|#\d+/gu)) {
    const index = match.index ?? 0
    if (index > last) {
      parts.push({ kind: "text", text: text.slice(last, index) })
    }
    const token = match[0]
    parts.push(
      token.startsWith("@")
        ? { kind: "mention", handle: token }
        : { kind: "ref", id: Number(token.slice(1)), text: token },
    )
    last = index + token.length
  }
  if (last < text.length) {
    parts.push({ kind: "text", text: text.slice(last) })
  }
  return parts
}
