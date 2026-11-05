export type AssistantFileKind = "audio" | "video" | "email" | "image" | "document"

const KIND_BY_EXTENSION: Record<string, AssistantFileKind> = {
  mp3: "audio", m4a: "audio", wav: "audio",
  mp4: "video", mov: "video",
  eml: "email", msg: "email",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", heic: "image",
}

/** What a file is, from its extension. */
export const assistantFileKind = (name: string): AssistantFileKind =>
  KIND_BY_EXTENSION[name.split(".").pop()?.toLowerCase() ?? ""] ?? "document"

/** Whether it's a recording, which can have a player and a transcript. */
export const isAssistantRecording = (name: string) => {
  const kind = assistantFileKind(name)
  return kind === "audio" || kind === "video"
}
