"use client"

import { useFormatter, useTranslations } from "next-intl"
import { RichText } from "@/app/_components/issue-detail/RichText"
import { latestMention } from "@/app/_lib/issues/mentions"
import type { Issue } from "@/app/_lib/issues/types"
import { useIssuesPage } from "../issues-context"

/** Who mentioned me, when, and the start of what they wrote. */
export const MentionFooter = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.split")
  const format = useFormatter()
  const page = useIssuesPage()
  const mention = latestMention(issue, page.me)
  if (!mention) {
    return null
  }
  const snippet = mention.text.replace(/\s+/g, " ").slice(0, 200)
  return (
    <span className="line-clamp-2 min-w-0 leading-snug">
      {t.rich("mention", {
        name: mention.who.split(" ")[0],
        time: format.relativeTime(mention.at, page.now),
        b: (chunks) => <span className="font-semibold text-zinc-700 dark:text-zinc-300">{chunks}</span>,
      })}{" "}
      <RichText text={snippet} me={page.me} issues={page.issues} />
    </span>
  )
}
