/** A line of a diff: kept as it was, removed from the old text, or added in the new one. */
export type DiffLine = { kind: "same" | "removed" | "added", text: string }

// past this many lines on either side, the comparison would get slow: show old and new whole
const MAX_DIFF_LINES = 2000

/** How `before` became `after`, line by line (longest common subsequence), in reading order. */
export const lineDiff = (before: string, after: string): DiffLine[] => {
  const a = before.split("\n")
  const b = after.split("\n")
  if (a.length > MAX_DIFF_LINES || b.length > MAX_DIFF_LINES) {
    return [...a.map((text) => ({ kind: "removed" as const, text })), ...b.map((text) => ({ kind: "added" as const, text }))]
  }

  // common[i][j]: the longest common subsequence of a[i..] and b[j..]
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1])
    }
  }

  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      lines.push({ kind: "same", text: a[i] })
      i++
      j++
    } else if (common[i + 1][j] >= common[i][j + 1]) {
      lines.push({ kind: "removed", text: a[i++] })
    } else {
      lines.push({ kind: "added", text: b[j++] })
    }
  }
  return [...lines, ...a.slice(i).map((text) => ({ kind: "removed" as const, text })), ...b.slice(j).map((text) => ({ kind: "added" as const, text }))]
}
