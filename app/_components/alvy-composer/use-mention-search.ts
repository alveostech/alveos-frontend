import { useEffect, useState } from "react"
import { type AssistantMention, searchAssistantMentions } from "@/app/_lib/assistant/assistant-mentions"
import { useSession } from "@/app/_providers/session-provider"

// a search waits this long after the last key
const DEBOUNCE_MS = 200

/**
 * The mentions matching `query` (what's typed after "@"; empty for the recent ones), searched once typing
 * pauses; `null` while closed. Results of an older query never replace a newer one's.
 */
export const useMentionSearch = (query: string | null) => {
  const { activeOrganizationId } = useSession()
  const [found, setFound] = useState<{ query: string, mentions: AssistantMention[] } | null>(null)

  useEffect(() => {
    if (query === null || activeOrganizationId === null) {
      return
    }
    let cancelled = false
    const timer = setTimeout(() => void searchAssistantMentions(activeOrganizationId, query).then((mentions) => {
      if (!cancelled && mentions) {
        setFound({ query, mentions })
      }
    }), DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [activeOrganizationId, query])

  return {
    mentions: query === null ? [] : found?.mentions ?? [],
    /** Still searching for what's typed now. */
    searching: query !== null && found?.query !== query,
  }
}
