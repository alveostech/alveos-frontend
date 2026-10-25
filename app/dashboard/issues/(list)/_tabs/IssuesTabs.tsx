"use client"

import { useTranslations } from "next-intl"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { useNeedsTriage } from "@/app/_lib/issues/use-needs-triage"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { ISSUES_TABS } from "./tab-items"

/** The Issues page's views as tabs, each pinnable to the sidebar. */
export const IssuesTabs = () => {
  const t = useTranslations("issues")
  const { isPinned, togglePin } = usePinnedViews()
  const { data: triage } = useNeedsTriage()

  return (
    <PageTabs
      label={t("tabsLabel")}
      items={ISSUES_TABS.map((tab) => {
        const label = t(`tabs.${tab.labelKey}`)
        return {
          href: tab.href,
          label,
          // What's waiting in Needs triage, in orange: it needs someone's attention.
          ...(tab.id === "triage" && triage && triage.issues.length > 0
            ? { count: triage.issues.length, countTone: "warning" as const }
            : {}),
          action: (
            <PinButton name={label} pinned={isPinned("issues", tab.id)} onToggle={() => togglePin("issues", tab.id)} />
          ),
        }
      })}
    />
  )
}
