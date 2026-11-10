import type client from "@/sdk/client"

type Data<T extends (...args: never[]) => Promise<{ data: unknown }>> = Awaited<ReturnType<T>>["data"]

/** A system prompt as the staff's list returns it: its default, the versions in use, where it comes from. */
export type AiPromptItem = Data<typeof client.staff.listAiPrompts>["items"][number]
export type AiPromptKey = AiPromptItem["promptKey"]
export type AiPromptVersion = Data<typeof client.staff.getAiPromptHistory>["items"][number]
export type AiPromptWarning = Data<typeof client.staff.saveAiPromptDraft>["warnings"][number]
export type AiPromptPreviewTarget = Parameters<typeof client.staff.previewAiPrompt>[0]["target"]
export type AiPromptPreviewResult = Data<typeof client.staff.previewAiPrompt>

/** Each prompt's page: the global one, or with `organizationId` that organization's own. */
export const promptHref = (promptKey: AiPromptKey, organizationId?: number) =>
  `/dashboard/staff/prompts/${promptKey}${organizationId === undefined ? "" : `?organizationId=${organizationId}`}`

/** What a scope sends now: its own version in use, else the global one, else the code's default. */
export const contentInUse = (prompt: AiPromptItem) =>
  prompt.organization?.content ?? prompt.global?.content ?? prompt.defaultContent

export type DiffLine = { kind: "same" | "added" | "removed", text: string }

/**
 * The lines of `after` against `before`: kept, added or removed, in order. A longest common subsequence of
 * lines, plenty for prompts of a few dozen lines.
 */
export const diffLines = (before: string, after: string): DiffLine[] => {
  const a = before.split("\n")
  const b = after.split("\n")
  // lengths[i][j]: the longest common subsequence of a[i..] and b[j..]
  const lengths = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i]![j] = a[i] === b[j] ? lengths[i + 1]![j + 1]! + 1 : Math.max(lengths[i + 1]![j]!, lengths[i]![j + 1]!)
    }
  }
  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      lines.push({ kind: "same", text: a[i]! })
      i++
      j++
    } else if (lengths[i + 1]![j]! >= lengths[i]![j + 1]!) {
      lines.push({ kind: "removed", text: a[i]! })
      i++
    } else {
      lines.push({ kind: "added", text: b[j]! })
      j++
    }
  }
  a.slice(i).forEach((text) => lines.push({ kind: "removed", text }))
  b.slice(j).forEach((text) => lines.push({ kind: "added", text }))
  return lines
}
