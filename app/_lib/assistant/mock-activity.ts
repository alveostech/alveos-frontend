import { type AssistantActivity, type AssistantActivitySummary, answeredExchange } from "./assistant-exchange"

// TEMPORARY: a made-up conversation, to see the activity panel with a transcript, tickets and files.
// Only in development; remove this file and its two uses in assistant-conversations.ts once done.

export const MOCK_ACTIVITY_ID = -1

export const mockActivityEnabled = process.env.NODE_ENV !== "production"

const TITLE = "Call cliente Rossi Srl: rimborsi"
const RECORDING = "call-rossi-srl-2026-11-06.mp3"

export const MOCK_ACTIVITY_SUMMARY: AssistantActivitySummary = {
  id: MOCK_ACTIVITY_ID,
  title: TITLE,
  updatedAt: new Date().toISOString(),
  fileNames: [RECORDING, "requisiti-portale-clienti-2.4.pdf", "screenshot-errore.png"],
  ticketCount: 3,
  toConfirmCount: 1,
}

export const MOCK_ACTIVITY: AssistantActivity = {
  id: MOCK_ACTIVITY_ID,
  title: TITLE,
  exchanges: [
    answeredExchange(
      {
        id: -101,
        question: "Ascolta la call con Rossi Srl e apri i ticket per i problemi che emergono.",
        files: [
          { id: -1, name: RECORDING, size: 4_812_000 },
          { id: -2, name: "requisiti-portale-clienti-2.4.pdf", size: 6_100 },
          { id: -3, name: "screenshot-errore.png", size: 182_400 },
        ],
      },
      {
        answer: "Dalla call emergono tre punti:\n\n"
          + "1. **Il portale non accetta richieste di rimborso sopra i 300€**: ho aperto SUP-41 (priorità alta).\n"
          + "2. **Le note di credito arrivano dopo 20 giorni** invece dei 15 previsti: ho aperto SUP-42.\n"
          + "3. **Il cliente chiede l'export CSV dello storico rimborsi**: è una richiesta nuova, da confermare.\n\n"
          + "Lo screenshot mostra l'errore `422 amount_exceeds_limit` sul passo di verifica.",
        links: [],
        sources: [],
        actions: [],
      },
    ),
  ],
  tickets: [
    {
      actionId: -201,
      kind: "create",
      key: "SUP-41",
      issueId: null,
      title: "Il portale rifiuta i rimborsi sopra i 300€",
      department: "Support",
      priority: "HIGH",
      changes: [],
      status: "done",
      error: null,
      evidence: { fileName: RECORDING, at: 98, quote: "ogni volta che supero i 300 euro mi dà errore" },
    },
    {
      actionId: -202,
      kind: "create",
      key: "SUP-42",
      issueId: null,
      title: "Note di credito emesse oltre i 15 giorni",
      department: "Operations",
      priority: "MEDIUM",
      changes: [],
      status: "done",
      error: null,
      evidence: { fileName: RECORDING, at: 214, quote: "l'ultima nota di credito è arrivata dopo venti giorni" },
    },
    {
      actionId: -203,
      kind: "create",
      key: null,
      issueId: null,
      title: "Export CSV dello storico rimborsi",
      department: "Product",
      priority: "LOW",
      changes: [],
      status: "toConfirm",
      error: null,
      evidence: { fileName: RECORDING, at: 301, quote: "ci servirebbe scaricare lo storico in CSV" },
    },
  ],
  transcripts: [
    {
      fileId: -201,
      fileName: RECORDING,
      status: "ready",
      speakers: [],
      durationSeconds: 342,
      // a made-up conversation, shown as a real transcript would be
      placeholder: false,
      lines: [
        { at: 0, speaker: "Giulia", text: "Buongiorno, grazie per il tempo. Partiamo dai rimborsi?" },
        { at: 12, speaker: "Marco (Rossi Srl)", text: "Sì, da due settimane abbiamo problemi con il portale." },
        {
          at: 98,
          speaker: "Marco (Rossi Srl)",
          text: "Le richieste piccole passano, ma ogni volta che supero i 300 euro mi dà errore e devo chiamarvi.",
          highlight: "ogni volta che supero i 300 euro mi dà errore",
          ticketKey: "SUP-41",
        },
        { at: 131, speaker: "Giulia", text: "Sopra i 300 serve l'approvazione di Operations, ma il portale dovrebbe accettarla comunque." },
        {
          at: 214,
          speaker: "Marco (Rossi Srl)",
          text: "Poi i tempi: l'ultima nota di credito è arrivata dopo venti giorni.",
          highlight: "l'ultima nota di credito è arrivata dopo venti giorni",
          ticketKey: "SUP-42",
        },
        { at: 240, speaker: "Giulia", text: "Verifico con Operations, il limite è quindici giorni." },
        {
          at: 301,
          speaker: "Marco (Rossi Srl)",
          text: "Ultima cosa: per la contabilità ci servirebbe scaricare lo storico in CSV.",
          highlight: "ci servirebbe scaricare lo storico in CSV",
        },
        { at: 330, speaker: "Giulia", text: "Lo porto al team di prodotto. Vi aggiorno entro venerdì." },
      ],
    },
  ],
}
