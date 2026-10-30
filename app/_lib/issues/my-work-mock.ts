// Mock fixtures for My work's sources, until the API has them.
import type { Source } from "./types"

const COFFEE_MACHINE_LEAKS = { id: 101, title: "Coffee machine leaks after descaling" }
const REPLACEMENT_GASKETS = { id: 104, title: "Order replacement gaskets for Q4" }

export const MOCK_MY_SOURCES: Source[] = [
  {
    id: 301,
    title: "Call with the customer",
    kind: "video",
    proposedChanges: 6,
    issue: COFFEE_MACHINE_LEAKS,
  },
  {
    id: 302,
    title: "Email thread from the distributor",
    kind: "document",
    proposedChanges: 3,
    issue: REPLACEMENT_GASKETS,
  },
]
