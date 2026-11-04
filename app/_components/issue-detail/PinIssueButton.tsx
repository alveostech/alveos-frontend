"use client"

import { PinButton } from "@/app/_components/pin-button/PinButton"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"

/** Pins one issue to the sidebar, from its page or drawer. */
export const PinIssueButton = ({ issueId, title }: { issueId: number, title: string }) => {
  const { isPinned, togglePin } = usePinnedViews()
  const viewId = String(issueId)
  return <PinButton boxed name={title} pinned={isPinned("issue", viewId)} onToggle={() => togglePin("issue", viewId)} />
}
