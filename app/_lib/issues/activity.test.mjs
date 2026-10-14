import assert from "node:assert/strict"
import { test } from "node:test"
import { clausesOf, GROUP_WINDOW_MS, groupActivity, hiddenChanges } from "./activity.ts"

const event = (id, at, who, payload) => ({ id, at, who, kind: "event", event: payload })

test("changes by one person close together become one line", () => {
  const items = groupActivity([
    event("a", 0, "Giulia", { type: "created", status: "todo" }),
    event("b", 1000, "Giulia", { type: "assigned", name: "Marco" }),
    event("c", 2000, "Giulia", { type: "assigned", name: "Giulia" }),
    event("d", 3000, "Marco", { type: "stage", from: "new", to: "triage" }),
  ])
  assert.equal(items.length, 2)
  assert.equal(items[0].kind, "changes")
  assert.deepEqual(items[0].entries.map((entry) => entry.id), ["a", "b", "c"])
  assert.equal(items[1].who, "Marco")
})

test("a gap longer than the window starts a new line", () => {
  const items = groupActivity([
    event("a", 0, "Giulia", { type: "priority", to: "high" }),
    event("b", GROUP_WINDOW_MS + 1, "Giulia", { type: "priority", to: "low" }),
  ])
  assert.equal(items.length, 2)
})

test("comments, decisions and changes with a note stand alone", () => {
  const items = groupActivity([
    event("a", 0, "Luca", { type: "priority", to: "high" }),
    { id: "b", at: 10, who: "Luca", kind: "comment", text: "hi" },
    event("c", 20, "Luca", { type: "approvalDecision", level: 0, outcome: "approved", channel: "web", note: "", onBehalfOf: null }),
    event("d", 30, "Luca", { type: "group", to: "Service desk", note: "wrong queue" }),
    event("e", 40, "Luca", { type: "priority", to: "low" }),
  ])
  assert.deepEqual(items.map((item) => item.kind), ["changes", "comment", "decision", "changes", "changes"])
})

test("clauses merge names and fields, and count the values left out", () => {
  const clauses = clausesOf([
    event("a", 0, "Marco", { type: "stage", from: "new", to: "triage" }),
    event("b", 1, "Marco", { type: "ticketField", field: "category", value: "Hardware" }),
    event("c", 2, "Marco", { type: "ticketField", field: "amount", value: "14400" }),
    event("d", 3, "Marco", { type: "assigned", name: "Elena" }),
    event("e", 4, "Marco", { type: "assigned", name: "Luca" }),
  ])
  assert.deepEqual(clauses.map((clause) => clause.kind), ["single", "fields", "assigned"])
  assert.deepEqual(clauses[2].names, ["Elena", "Luca"])
  assert.equal(hiddenChanges(clauses), 2)
})

test("a single field set shows its value, so nothing is hidden", () => {
  const clauses = clausesOf([event("a", 0, "Marco", { type: "ticketField", field: "category", value: "Hardware" })])
  assert.equal(hiddenChanges(clauses), 0)
})
