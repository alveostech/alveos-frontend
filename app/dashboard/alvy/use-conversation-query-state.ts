import { useEffect, useRef } from "react"
import { parseAsInteger, useQueryState } from "nuqs"

type ConversationQueryStateOptions = {
  /**
   * Whether conversations can be opened: the organization's history came in. Before, the session may still be
   * loading, and the organization's start would clear what was opened.
   */
  ready: boolean
  /** The conversation on screen; null for a new one not saved yet. */
  activeId: number | null
  /** Shows a saved conversation; `false` when it's gone. */
  open: (conversationId: number) => Promise<boolean>
}

/**
 * The conversation on the Alvy page, kept in the URL (`?c=12`) so a refresh (or a shared link) shows it again.
 * Opening the page with one shows it, once; a conversation saved with its first question fills it in. Changing
 * it (`select`, `clear`) replaces the history entry, rather than adding one per conversation.
 */
export const useConversationQueryState = ({ ready, activeId, open }: ConversationQueryStateOptions) => {
  const [conversationId, setConversationId] = useQueryState("c", parseAsInteger)
  const restored = useRef(false)

  // The page opened on a conversation: show it, once it can be opened, or drop it from the URL when it's gone.
  useEffect(() => {
    if (restored.current || !ready) {
      return
    }
    restored.current = true
    if (conversationId !== null && conversationId !== activeId) {
      void open(conversationId).then((found) => {
        if (!found) {
          void setConversationId(null)
        }
      })
    }
  }, [ready, conversationId, activeId, open, setConversationId])

  // A new conversation got its id with its first question (or one was on screen from before, without the URL saying so).
  useEffect(() => {
    if (restored.current && activeId !== null && conversationId === null) {
      void setConversationId(activeId)
    }
  }, [activeId, conversationId, setConversationId])

  return {
    /** The conversation the URL names, maybe still loading. */
    conversationId,
    /** Shows a saved conversation, and names it in the URL. */
    select: (id: number) => {
      void setConversationId(id)
      void open(id).then((found) => {
        if (!found) {
          void setConversationId(null)
        }
      })
    },
    /** For a new conversation, or once it's deleted. */
    clear: () => void setConversationId(null),
  }
}
