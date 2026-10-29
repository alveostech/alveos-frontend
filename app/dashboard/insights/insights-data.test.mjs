import assert from "node:assert/strict"
import { test } from "node:test"
import {
  DEPARTMENTS,
  SAMPLE_TICKETS,
  dateForDay,
  median,
  selectTickets,
  summarize,
  toCsv,
} from "./insights-data.ts"

test("reporting windows include every UTC day exactly once and never overlap", () => {
  for (const days of [7, 14, 30]) {
    const current = selectTickets(days, "all")
    const previous = selectTickets(days, "all", true)
    assert.equal(new Set(current.map((ticket) => ticket.day)).size, days)
    assert.equal(new Set(previous.map((ticket) => ticket.day)).size, days)
    const currentIds = new Set(current.map((ticket) => ticket.id))
    assert.ok(previous.every((ticket) => !currentIds.has(ticket.id)))
    assert.ok(current.every((ticket) => ticket.day > -days && ticket.day <= 0))
    assert.ok(
      previous.every((ticket) => ticket.day > -2 * days && ticket.day <= -days),
    )
    assert.equal(
      DEPARTMENTS.reduce(
        (sum, department) => sum + selectTickets(days, department).length,
        0,
      ),
      current.length,
    )
  }
  assert.equal(dateForDay(-29).toISOString().slice(0, 10), "2026-08-30")
  assert.equal(
    selectTickets(30, "all").length + selectTickets(30, "all", true).length,
    SAMPLE_TICKETS.length,
  )
})

test("metrics use medians, exclude unresolved durations, and handle empty results", () => {
  const base = SAMPLE_TICKETS[0]
  const report = summarize([
    {
      ...base,
      responseMinutes: 10,
      resolved: true,
      resolutionMinutes: 60,
      slaMet: true,
      assisted: true,
    },
    {
      ...base,
      responseMinutes: 20,
      resolved: false,
      resolutionMinutes: null,
      slaMet: false,
      assisted: false,
    },
    {
      ...base,
      responseMinutes: 90,
      resolved: true,
      resolutionMinutes: 180,
      slaMet: true,
      assisted: false,
    },
  ])
  assert.equal(report.response, 20)
  assert.equal(report.resolution, 120)
  assert.equal(report.resolved, 2)
  assert.equal(report.assisted, 1)
  assert.equal(report.sla, (2 / 3) * 100)
  assert.equal(median([40, 10]), 25)
  assert.deepEqual(summarize([]), {
    received: 0,
    resolved: 0,
    response: null,
    resolution: null,
    sla: null,
    assisted: 0,
  })
})

test("CSV preserves quoted, multiline and non-English values", () => {
  assert.equal(
    toCsv([["München, team", 'A "quote"', "line\nbreak", 42]]),
    '\uFEFF"München, team","A ""quote""","line\nbreak","42"',
  )
})
