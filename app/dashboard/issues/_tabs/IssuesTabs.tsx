"use client"

import { useTranslations } from "next-intl"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { ISSUES_TABS } from "./tab-items"

/** The Issues page's views as tabs, each pinnable to the sidebar. */
export const IssuesTabs = () => {
  const t = useTranslations("issues")
  const { isPinned, togglePin } = usePinnedViews()

  return (
    <PageTabs
      label={t("tabsLabel")}
      items={ISSUES_TABS.map((tab) => {
        const label = t(`tabs.${tab.labelKey}`)
        return {
          href: tab.href,
          label,
          action: (
            <PinButton name={label} pinned={isPinned("issues", tab.id)} onToggle={() => togglePin("issues", tab.id)} />
          ),
        }
      })}
    />
  )
}
