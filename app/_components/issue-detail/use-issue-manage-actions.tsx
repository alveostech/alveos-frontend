"use client"

import { useState } from "react"
import { ArrowRightLeft, Ellipsis, Share2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Menu } from "@/app/_components/menu/Menu"
import { MoveIssueModal } from "@/app/_components/move-issue-modal/MoveIssueModal"
import { ShareIssueModal } from "@/app/_components/share-issue-modal/ShareIssueModal"
import { notifyIssuesChanged } from "@/app/_lib/issues/issue-events"
import type { IssueDetail } from "@/app/_lib/issues/types"

type UseIssueManageActionsOptions = {
  /** `null` while loading, or when the user can't share or move it (no department access). */
  issue: IssueDetail | null
  /** Prefixes the menu's id, e.g. "issue-drawer". */
  idPrefix: string
  /** Shows Share as an icon only, for narrow headers like the drawer's. */
  compact?: boolean
  /** The issue's shares changed: reload it. Other issue lists are told already. */
  onShared: () => void
  /** The issue went to another department. Other issue lists are told already. */
  onMoved: () => void
}

/**
 * Share and "More actions › Move to department" for an issue, with their modals:
 * render `buttons` in the header and `modals` anywhere. `openShare` opens the
 * share modal from elsewhere, e.g. the visibility note's "Manage access".
 */
export const useIssueManageActions = ({ issue, idPrefix, compact = false, onShared, onMoved }: UseIssueManageActionsOptions) => {
  const t = useTranslations("issueDetail")
  // A fresh key per opening, so each modal starts over.
  const [shareKey, setShareKey] = useState<number | null>(null)
  const [moveKey, setMoveKey] = useState<number | null>(null)
  const openShare = () => setShareKey(Date.now())

  const buttons = issue && (
    <>
      {compact ? (
        <Button variant="secondary" size="sm" square icon={Share2} aria-label={t("share")} title={t("share")} onClick={openShare} />
      ) : (
        <Button variant="secondary" size="sm" icon={Share2} onClick={openShare}>
          {t("share")}
        </Button>
      )}
      <Menu
        id={`${idPrefix}-more-actions`}
        align="end"
        trigger={{ variant: "secondary", size: "sm", square: true, icon: Ellipsis, "aria-label": t("moreActions") }}
        items={[{ id: "move", label: t("moveToDepartment"), icon: ArrowRightLeft, onSelect: () => setMoveKey(Date.now()) }]}
      />
    </>
  )

  const modals = issue && (
    <>
      {shareKey !== null && (
        <ShareIssueModal
          key={shareKey}
          open
          onClose={() => setShareKey(null)}
          issueId={issue.id}
          sharedWith={issue.visibility.sharedWith}
          onChange={() => {
            onShared()
            notifyIssuesChanged()
          }}
        />
      )}
      {moveKey !== null && (
        <MoveIssueModal
          key={moveKey}
          open
          onClose={() => setMoveKey(null)}
          issueId={issue.id}
          onMoved={() => {
            notifyIssuesChanged()
            onMoved()
          }}
        />
      )}
    </>
  )

  return { buttons, modals, openShare: issue ? openShare : undefined }
}
