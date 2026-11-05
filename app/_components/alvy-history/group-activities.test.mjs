import assert from "node:assert/strict"
import { test } from "node:test"
import { activityGroupOf, groupActivities, matchesActivity } from "./group-activities.ts"

// A Thursday.
const NOW = new Date(2026, 10, 5, 12, 0)

const activity = (id, updatedAt, files = []) => ({
  id,
  title: `Activity ${id}`,
  updatedAt: updatedAt.toISOString(),
  tickets: [],
  transcripts: [],
  exchanges: [{ id: 1, question: "?", files, status: "thinking" }],
})

test("activityGroupOf goes by calendar day, with weeks starting on Monday", () => {
  assert.equal(activityGroupOf(new Date(2026, 10, 5, 0, 0), NOW), "today")
  assert.equal(activityGroupOf(new Date(2026, 10, 4, 23, 59), NOW), "yesterday")
  assert.equal(activityGroupOf(new Date(2026, 10, 4, 0, 0), NOW), "yesterday")
  assert.equal(activityGroupOf(new Date(2026, 10, 3, 23, 59), NOW), "thisWeek")
  assert.equal(activityGroupOf(new Date(2026, 10, 2, 0, 0), NOW), "thisWeek")
  assert.equal(activityGroupOf(new Date(2026, 10, 1, 23, 59), NOW), "older")
})

test("activityGroupOf treats Sunday as the end of its week", () => {
  const sunday = new Date(2026, 10, 8, 12, 0)
  assert.equal(activityGroupOf(new Date(2026, 10, 2, 0, 0), sunday), "thisWeek")
  assert.equal(activityGroupOf(new Date(2026, 10, 1, 23, 59), sunday), "older")
})

test("groupActivities sorts by most recent and leaves out empty groups", () => {
  const groups = groupActivities([
    activity("old", new Date(2026, 9, 1)),
    activity("morning", new Date(2026, 10, 5, 9, 0)),
    activity("noon", new Date(2026, 10, 5, 11, 0)),
  ], NOW)
  assert.deepEqual(groups.map((group) => [group.key, group.activities.map(({ id }) => id)]), [
    ["today", ["noon", "morning"]],
    ["older", ["old"]],
  ])
})

test("matchesActivity looks in the title and the file names, ignoring case", () => {
  const withFile = activity("a", NOW, [{ name: "Grinder.mp4", size: 1 }])
  assert.equal(matchesActivity(withFile, "  "), true)
  assert.equal(matchesActivity(withFile, "ACTIVITY"), true)
  assert.equal(matchesActivity(withFile, "grinder"), true)
  assert.equal(matchesActivity(withFile, "gasket"), false)
})
