// Mock fixtures for Alvy's history, standing in for backend data until the API serves it.

import type { AssistantFile } from "./assistant-files"
import type { AssistantActivity, AssistantExchange } from "./use-assistant"

/** Today's date minus `daysAgo`, at that time, and never in the future. */
const at = (now: Date, daysAgo: number, hours: number, minutes: number) => {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hours, minutes)
  return new Date(Math.min(date.getTime(), now.getTime())).toISOString()
}

/** Negative ids: they can't clash with the ids of the questions asked in this session. */
const exchange = (id: number, question: string, answer: string, files: AssistantFile[] = []): AssistantExchange => ({
  id,
  question,
  files,
  actions: [],
  status: "answered",
  answer,
  raw: answer,
  sources: [],
})

const MB = 1024 * 1024

/** Built on demand, not at import: the dates are relative to now, and the server's now isn't the browser's. */
export const mockActivities = (now = new Date()): AssistantActivity[] => [
  {
    id: "mock-bar-centrale",
    title: "Bar Centrale call + 2 emails",
    updatedAt: at(now, 0, 10, 24),
    tickets: [
      { key: "SUP-148", title: "Grinder X200 makes a loud noise", department: "Support", priority: "high", source: "call 1:38", status: "created" },
      { key: "OPS-31", title: "Gasket delivery date", department: "Operations", priority: "medium", source: "email", status: "toConfirm" },
      { key: "SUP-150", title: "Descaling light always on", department: "Support", priority: "medium", source: "call 2:05", status: "created" },
    ],
    transcripts: [
      {
        fileName: "call-bar-centrale.m4a",
        durationSeconds: 252,
        lines: [
          { at: 4, speaker: "Customer", text: "Good morning, I'm calling from Bar Centrale about the coffee machine." },
          { at: 11, speaker: "Marco R.", text: "Good morning, go ahead." },
          { at: 98, speaker: "Customer", text: "Since yesterday the grinder makes a really loud noise when I turn it on.", highlight: "grinder makes a really loud noise", ticketKey: "SUP-148" },
          { at: 125, speaker: "Customer", text: "And the descaling light stays on, even after the cycle.", highlight: "descaling light stays on", ticketKey: "SUP-150" },
          { at: 151, speaker: "Marco R.", text: "Got it. I'll send a technician; in the meantime please don't use it." },
          { at: 182, speaker: "Customer", text: "Oh, and the gasket we ordered? You said Tuesday.", ticketKey: "OPS-31" },
          { at: 200, speaker: "Marco R.", text: "I'll check with the warehouse and get back to you today." },
        ],
      },
      {
        fileName: "grinder-x200.mp4",
        durationSeconds: 48,
        lines: [
          { at: 3, speaker: "Customer", text: "This is the noise as soon as I turn it on.", highlight: "the noise", ticketKey: "SUP-148" },
          { at: 31, speaker: "Customer", text: "It stops after I switch to the second grind setting." },
        ],
      },
    ],
    exchanges: [
      exchange(
        -1,
        "Analyse these files and open the tickets Support needs.",
        "The customer at **Bar Centrale** reports a loud noise from the X200 grinder and a descaling light that stays on. In the email they also ask when the ordered gasket will arrive.\n\nI created **3 tickets**; the second needs your confirmation because it changes a delivery date.",
        [
          { name: "call-bar-centrale.m4a", size: 38 * MB },
          { name: "re-noisy-grinder.eml", size: 2.4 * MB },
          { name: "grinder-x200.mp4", size: 64 * MB },
        ],
      ),
    ],
  },
  {
    id: "mock-weekly-summary",
    title: "Weekly Support summary",
    updatedAt: at(now, 0, 9, 12),
    tickets: [],
    transcripts: [],
    exchanges: [
      exchange(-2, "Summarise this week for Support.", "Support closed **24 tickets** this week and 6 are still open. Grinder noise is the most frequent topic, with 5 reports."),
    ],
  },
  {
    id: "mock-grinder-video",
    title: "Grinder X200 fault video",
    updatedAt: at(now, 1, 15, 2),
    tickets: [
      { key: "SUP-141", title: "Grinder X200 coupling worn", department: "Support", priority: "high", source: "video 0:12", status: "created" },
    ],
    transcripts: [
      {
        fileName: "grinder-fault.mov",
        durationSeconds: 36,
        lines: [
          { at: 2, speaker: "Technician", text: "I'm starting the grinder with an empty hopper." },
          { at: 12, speaker: "Technician", text: "You can see the burrs stop while the motor keeps running.", highlight: "burrs stop while the motor keeps running", ticketKey: "SUP-141" },
        ],
      },
    ],
    exchanges: [
      exchange(
        -3,
        "What is wrong with the grinder in this video?",
        "The burrs stop after a few seconds while the motor keeps running, which points to a worn coupling. I created **1 ticket** for Support.",
        [{ name: "grinder-fault.mov", size: 112 * MB }],
      ),
    ],
  },
  {
    id: "mock-recurring",
    title: "What keeps coming back?",
    updatedAt: at(now, 1, 16, 40),
    tickets: [],
    transcripts: [],
    exchanges: [
      exchange(-4, "What keeps coming back?", "Three topics keep coming back: grinder noise, the descaling light and gasket delivery dates."),
    ],
  },
  {
    id: "mock-gasket-supplier",
    title: "Gasket supplier email",
    updatedAt: at(now, 3, 11, 30),
    tickets: [
      { key: "OPS-28", title: "Gasket delivery moved back one week", department: "Operations", priority: "medium", source: "email", status: "created" },
      { key: "SUP-136", title: "Tell customers about the gasket delay", department: "Support", priority: "low", source: "delivery-schedule.pdf", status: "created" },
    ],
    transcripts: [],
    exchanges: [
      exchange(
        -5,
        "Read the supplier's email and tell me what changes for us.",
        "The supplier moves the gasket delivery back by one week. I created **2 tickets**: one for Operations and one to tell the customers involved.",
        [
          { name: "gasket-supplier.eml", size: 0.3 * MB },
          { name: "delivery-schedule.pdf", size: 1.1 * MB },
        ],
      ),
    ],
  },
  {
    id: "mock-reassign",
    title: "Reassign Marco's tickets",
    updatedAt: at(now, 3, 9, 15),
    tickets: [],
    transcripts: [],
    exchanges: [
      exchange(-6, "Which of Marco's tickets should I reassign this week?", "Marco has 4 open tickets. The 2 with a deadline this week are the ones to reassign first."),
    ],
  },
  {
    id: "mock-hotel-lago",
    title: "Hotel Lago maintenance call",
    updatedAt: at(now, 4, 17, 45),
    tickets: [
      { key: "OPS-26", title: "Schedule maintenance at Hotel Lago", department: "Operations", priority: "medium", source: "call 0:42", status: "created" },
      { key: "SUP-133", title: "Leak on Hotel Lago's second machine", department: "Support", priority: "high", source: "call 1:15", status: "created" },
    ],
    transcripts: [
      {
        fileName: "hotel-lago-call.mp3",
        durationSeconds: 134,
        lines: [
          { at: 42, speaker: "Customer", text: "We'd like to book the yearly maintenance visit.", highlight: "yearly maintenance visit", ticketKey: "OPS-26" },
          { at: 75, speaker: "Customer", text: "Also, the second machine is leaking from the bottom.", highlight: "second machine is leaking", ticketKey: "SUP-133" },
          { at: 101, speaker: "Marco R.", text: "Thanks, I'll open both requests now." },
        ],
      },
    ],
    exchanges: [
      exchange(
        -7,
        "Open the tickets from this call.",
        "**Hotel Lago** asks for a scheduled maintenance visit and reports a leak on the second machine. I created **2 tickets**.",
        [{ name: "hotel-lago-call.mp3", size: 21 * MB }],
      ),
    ],
  },
]
