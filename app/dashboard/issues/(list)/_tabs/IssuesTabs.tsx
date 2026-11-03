"use client"

import { useRouter } from "next/navigation"
import { Folder } from "lucide-react"
import { useTranslations } from "next-intl"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { RemoveTabButton } from "@/app/_components/remove-tab-button/RemoveTabButton"
import { useNeedsTriage } from "@/app/_lib/issues/use-needs-triage"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { savedViewHref, useActiveSavedView, useSavedViews, type IssuesSavedView } from "@/app/_providers/saved-views-provider"
import { ISSUES_TABS } from "./tab-items"

/** The Issues page's views as tabs, the saved ones after the default ones, each pinnable to the sidebar. */
export const IssuesTabs = () => {
  const t = useTranslations("issues")
  const router = useRouter()
  const { isPinned, togglePin } = usePinnedViews()
  const { data: triage } = useNeedsTriage()
  const { views, removeView } = useSavedViews()
  const activeView = useActiveSavedView()

  const remove = (view: IssuesSavedView) => {
    if (isPinned("issues", view.id)) {
      togglePin("issues", view.id)
    }
    removeView(view.id)
    if (view.id === activeView?.id) {
      router.replace(view.path)
    }
  }

  return (
    <PageTabs
      variant="browser"
      label={t("tabsLabel")}
      items={[
        ...ISSUES_TABS.map((tab) => {
          const label = t(`tabs.${tab.labelKey}`)
          return {
            href: tab.href,
            label,
            icon: tab.icon,
            // A saved view open on this tab's page takes the highlight.
            ...(activeView ? { active: false } : {}),
            // What's waiting in Needs triage, in orange: it needs someone's attention.
            ...(tab.id === "triage" && triage && triage.issues.length > 0
              ? { count: triage.issues.length, countTone: "warning" as const }
              : {}),
            action: (
              <PinButton name={label} pinned={isPinned("issues", tab.id)} onToggle={() => togglePin("issues", tab.id)} />
            ),
          }
        }),
        ...views.map((view) => ({
          href: savedViewHref(view),
          label: view.name,
          icon: Folder,
          active: view.id === activeView?.id,
          action: (
            <>
              <PinButton name={view.name} pinned={isPinned("issues", view.id)} onToggle={() => togglePin("issues", view.id)} />
              <RemoveTabButton label={t("deleteView", { name: view.name })} onRemove={() => remove(view)} />
            </>
          ),
        })),
      ]}
    />
  )
}
