import assert from "node:assert/strict"
import { test } from "node:test"
import {
  FIRST_DAY,
  channelTotals,
  chartTotals,
  dailyTotals,
  dateForDay,
  periodRanges,
  median,
  sampleTickets,
  selectTickets,
  summarize,
  toCsv,
} from "./insights-data.ts"

const DEPARTMENTS = [4, 9, 12]
const PROJECTS = [1, 2]
const SAMPLE_TICKETS = sampleTickets(DEPARTMENTS, PROJECTS)

const isoDay = (day) => dateForDay(day).toISOString().slice(0, 10)
const RANGE_30 = periodRanges("30d").current

test("rolling periods cover every UTC day exactly once and never overlap", () => {
  for (const [period, days] of [
    ["7d", 7],
    ["30d", 30],
  ]) {
    const ranges = periodRanges(period)
    const current = selectTickets(SAMPLE_TICKETS, ranges.current, "all", "all")
    const previous = selectTickets(
      SAMPLE_TICKETS,
      ranges.previous,
      "all",
      "all",
    )
    assert.equal(new Set(current.map((ticket) => ticket.day)).size, days)
    assert.equal(new Set(previous.map((ticket) => ticket.day)).size, days)
    const currentIds = new Set(current.map((ticket) => ticket.id))
    assert.ok(previous.every((ticket) => !currentIds.has(ticket.id)))
    assert.equal(ranges.previous.to, ranges.current.from - 1)
    assert.equal(
      DEPARTMENTS.reduce(
        (sum, department) =>
          sum +
          selectTickets(SAMPLE_TICKETS, ranges.current, department, "all")
            .length,
        0,
      ),
      current.length,
    )
  }
  assert.equal(isoDay(RANGE_30.from), "2026-08-30")
})

test("month and year to date compare with the same span before", () => {
  const month = periodRanges("month")
  assert.equal(isoDay(month.current.from), "2026-09-01")
  assert.equal(isoDay(month.current.to), "2026-09-28")
  assert.equal(isoDay(month.previous.from), "2026-08-01")
  assert.equal(isoDay(month.previous.to), "2026-08-28")
  const year = periodRanges("year")
  assert.equal(isoDay(year.current.from), "2026-01-01")
  assert.equal(isoDay(year.previous.from), "2025-01-01")
  assert.equal(isoDay(year.previous.to), "2025-09-28")
  const all = periodRanges("all")
  assert.equal(all.previous, null)
  assert.equal(isoDay(all.current.from), isoDay(FIRST_DAY))
  assert.equal(
    selectTickets(SAMPLE_TICKETS, all.current, "all", "all").length,
    SAMPLE_TICKETS.length,
  )
})

test("daily totals match the selected tickets", () => {
  const tickets = selectTickets(SAMPLE_TICKETS, RANGE_30, "all", "all")
  const series = dailyTotals(tickets, RANGE_30)
  assert.equal(series.length, 30)
  assert.equal(
    series.reduce((sum, row) => sum + row.received, 0),
    tickets.length,
  )
  assert.equal(
    series.reduce((sum, row) => sum + row.resolved, 0),
    tickets.filter((ticket) => ticket.resolved).length,
  )
})

test("chart shows days up to a month, calendar months beyond", () => {
  const month = periodRanges("month").current
  assert.equal(chartTotals(SAMPLE_TICKETS, month).unit, "day")
  const year = periodRanges("year").current
  const tickets = selectTickets(SAMPLE_TICKETS, year, "all", "all")
  const { unit, series } = chartTotals(tickets, year)
  assert.equal(unit, "month")
  assert.deepEqual(
    series.map((row) => isoDay(row.day)),
    Array.from({ length: 9 }, (_, index) => `2026-0${index + 1}-01`),
  )
  assert.equal(
    series.reduce((sum, row) => sum + row.received, 0),
    tickets.length,
  )
  assert.equal(
    chartTotals(SAMPLE_TICKETS, periodRanges("all").current).series.length,
    21,
  )
})

test("channel totals add up to the selected tickets", () => {
  for (const department of DEPARTMENTS) {
    for (const project of ["all", ...PROJECTS]) {
      const tickets = selectTickets(
        SAMPLE_TICKETS,
        RANGE_30,
        department,
        project,
      )
      const totals = channelTotals(tickets)
      assert.deepEqual(
        totals.map((row) => row.channel),
        ["form", "email", "calls"],
      )
      assert.ok(totals.every((row) => row.count > 0))
      assert.equal(
        totals.reduce((sum, row) => sum + row.count, 0),
        tickets.length,
      )
    }
  }
  assert.ok(channelTotals([]).every((row) => row.count === 0))
})

test("project filter combines with the department filter", () => {
  const current = selectTickets(SAMPLE_TICKETS, RANGE_30, "all", "all")
  const withoutProject = current.filter((ticket) => ticket.project === null)
  assert.ok(withoutProject.length > 0)
  assert.equal(
    PROJECTS.reduce(
      (sum, project) =>
        sum + selectTickets(SAMPLE_TICKETS, RANGE_30, "all", project).length,
      withoutProject.length,
    ),
    current.length,
  )
  assert.ok(
    selectTickets(SAMPLE_TICKETS, RANGE_30, 4, 2).every(
      (ticket) => ticket.department === 4 && ticket.project === 2,
    ),
  )
})

test("sample tickets only use the given departments and projects", () => {
  assert.ok(
    SAMPLE_TICKETS.every((ticket) => DEPARTMENTS.includes(ticket.department)),
  )
  assert.deepEqual(sampleTickets([]), [])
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
