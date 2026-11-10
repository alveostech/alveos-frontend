import client from "@/sdk/client"

type AskAssistantBody = Parameters<typeof client.assistant.askAssistant>[0]
type AskAssistantAnswer = Awaited<ReturnType<typeof client.assistant.askAssistant>>["data"]

/** Something Alvy proposed to do, waiting for the person to confirm it, and where it stands. */
export type AssistantAction = AskAssistantAnswer["actions"][number]

/** What happens while Alvy answers, besides the text: what it looks up and what it proposes. */
export type AssistantStreamHandlers = {
  onText: (text: string) => void
  /** A tool's name, e.g. `search_knowledge`, as Alvy calls it. */
  onTool?: (name: string) => void
  onAction?: (action: AssistantAction) => void
  /** A saved conversation's question: where it was saved, before the answer. */
  onConversation?: (conversation: AssistantConversationRef) => void
  /** Following an answer again midway: what it had so far, before the rest. */
  onSnapshot?: (snapshot: AssistantAnswerSnapshot) => void
}

/** What an answer being written had so far, when it's followed again (e.g. after a reload). */
export type AssistantAnswerSnapshot = { text: string, tool: string | null, actions: AssistantAction[] }

/** The saved conversation a question went in: its id and title, and the question's own id. */
export type AssistantConversationRef = { id: number, title: string, exchangeId: number }

/** Why an answer didn't come: the organization is out of AI credits (402), the model is off or didn't answer (503), anything else. */
export type AssistantFailure = "credits" | "unavailable" | "failed"

export type AssistantStreamResult = { answer: AskAssistantAnswer } | { failure: AssistantFailure }

/** One Server-Sent Event: its name and its JSON data. */
export const parseEvent = (block: string) => {
  let event = "message"
  let data = ""
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim()
    } else if (line.startsWith("data:")) {
      data += line.slice(5).trim()
    }
  }
  try {
    return { event, data: JSON.parse(data) as unknown }
  } catch {
    return null
  }
}

/** POSTs to one of the API's streaming routes, with the SDK client's base URL, cookies and language. */
export const postStream = (path: string, body: unknown, signal?: AbortSignal) =>
  fetch(`${client.instance.defaults.baseURL}${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(document.documentElement.lang && { "Accept-Language": document.documentElement.lang }),
    },
    body: JSON.stringify(body),
    signal,
  })

/** Reads an answer's Server-Sent Events, passing each to its handler, until `done` or `error`. */
const readAnswer = async(
  body: ReadableStream<BufferSource>,
  { onText, onTool, onAction, onConversation, onSnapshot }: AssistantStreamHandlers,
): Promise<AssistantStreamResult> => {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let buffered = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) {
        return { failure: "failed" }
      }
      buffered += value
      const blocks = buffered.split("\n\n")
      buffered = blocks.pop() ?? ""
      for (const block of blocks) {
        const parsed = parseEvent(block)
        if (parsed?.event === "conversation") {
          onConversation?.(parsed.data as AssistantConversationRef)
        } else if (parsed?.event === "snapshot") {
          onSnapshot?.(parsed.data as AssistantAnswerSnapshot)
        } else if (parsed?.event === "delta") {
          onText((parsed.data as { text: string }).text)
        } else if (parsed?.event === "tool") {
          onTool?.((parsed.data as { name: string }).name)
        } else if (parsed?.event === "action") {
          onAction?.(parsed.data as AssistantAction)
        } else if (parsed?.event === "done") {
          return { answer: parsed.data as AskAssistantAnswer }
        } else if (parsed?.event === "error") {
          return { failure: (parsed.data as { reason: AssistantFailure }).reason }
        }
      }
    }
  } catch {
    return { failure: "failed" }
  }
}

/**
 * Asks Alvy through `askAssistantStream`, passing each piece of the answer to `onText` as it's written,
 * and what it looks up and proposes as it does. The SDK client can't read a stream, so this is a plain
 * `fetch` with the same base URL, cookies and language. A saved question goes on being answered if the
 * page goes: `followAssistantExchange` picks it up again.
 */
export const askAssistantStream = async(body: AskAssistantBody, handlers: AssistantStreamHandlers, signal?: AbortSignal): Promise<AssistantStreamResult> => {
  let response: Response
  try {
    response = await postStream("/assistant/ask/stream", body, signal)
  } catch {
    return { failure: "failed" }
  }
  if (!response.ok || !response.body) {
    return { failure: response.status === 402 ? "credits" : response.status === 503 ? "unavailable" : "failed" }
  }
  return readAnswer(response.body, handlers)
}

/**
 * Follows again an answer still being written (e.g. after a reload): `onSnapshot` with what it has so far,
 * then the rest as `askAssistantStream`. `notHere` when this API instance isn't writing it (done meanwhile,
 * or written by another one): load the conversation instead.
 */
export const followAssistantExchange = async(
  organizationId: number,
  exchangeId: number,
  handlers: AssistantStreamHandlers,
  signal?: AbortSignal,
): Promise<AssistantStreamResult | { failure: "notHere" }> => {
  let response: Response
  try {
    response = await postStream("/assistant/exchanges/stream", { handler: { targetOrganizationId: organizationId }, exchangeId }, signal)
  } catch {
    return { failure: "failed" }
  }
  if (response.status === 409) {
    return { failure: "notHere" }
  }
  if (!response.ok || !response.body) {
    return { failure: "failed" }
  }
  return readAnswer(response.body, handlers)
}

/** Stops an answer being written, keeping what's written so far: its stream ends with it. Whether the API stopped it. */
export const stopAssistantExchange = async(organizationId: number, exchangeId: number) => {
  try {
    const { status } = await client.assistant.stopAssistantExchange({ handler: { targetOrganizationId: organizationId }, exchangeId })
    return status === 200
  } catch {
    return false
  }
}
