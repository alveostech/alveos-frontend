"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, ListChecks } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { SidebarHoverLabel } from "./SidebarHoverLabel"
import { SIDEBAR_FOCUS_RING } from "./sidebar-classes"
import { ONBOARDING_STEPS, useOnboarding, type OnboardingStep } from "./use-onboarding"

// Where each step is done.
const STEP_HREFS: Record<OnboardingStep, string> = {
  department: "/dashboard/departments",
  people: "/dashboard/organization/users",
  knowledge: "/dashboard/knowledge-base",
  issue: "/dashboard/issues/all",
}

/**
 * The setup of a new organization, for its admins, above the notifications: how many of its first steps are done,
 * on every page and without taking room from any. A click lists the steps, each a link to where it's done. It
 * goes away by itself once they all are, or when dismissed.
 */
export const SidebarOnboarding = ({ organizationId, collapsed }: { organizationId: number | null, collapsed: boolean }) => {
  const t = useTranslations("onboarding")
  const { progress, dismiss } = useOnboarding(organizationId, true)
  const [open, setOpen] = useState(false)

  if (!progress) {
    return null
  }

  const done = ONBOARDING_STEPS.filter((step) => progress[step]).length
  const total = ONBOARDING_STEPS.length
  const summary = t("progress", { done, total })

  const trigger = collapsed ? (
    <button
      type="button"
      aria-label={`${t("title")}: ${summary}`}
      onClick={() => setOpen(true)}
      className={`relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-transparent text-sidebar-text hover:bg-fg/[.04] dark:hover:bg-white/[.04] ${SIDEBAR_FOCUS_RING}`}
    >
      <ListChecks aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
      <span aria-hidden className="absolute -top-0.5 -right-0.5 rounded-full bg-sidebar-active px-1 text-[11px] leading-4 font-medium text-sidebar-user-name">
        {done}/{total}
      </span>
    </button>
  ) : (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`sidebar-reveal mb-1 flex w-full cursor-pointer flex-col gap-2 rounded-xl border border-sidebar-card-border px-2.5 py-2.5 text-left hover:bg-fg/[.04] dark:hover:bg-white/[.04] ${SIDEBAR_FOCUS_RING}`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate text-sm font-medium text-sidebar-user-name">{t("title")}</span>
        <span className="shrink-0 text-xs text-sidebar-meta">{summary}</span>
      </span>
      <span aria-hidden className="h-1 overflow-hidden rounded-full bg-sidebar-active">
        <span className="block h-full rounded-full bg-sidebar-user-name" style={{ width: `${(done / total) * 100}%` }} />
      </span>
    </button>
  )

  return (
    <>
      {collapsed ? <SidebarHoverLabel label={`${t("title")} · ${summary}`}>{trigger}</SidebarHoverLabel> : trigger}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={t("title")}
        description={t("description")}
        footer={
          <Button
            variant="ghost"
            className="mr-auto"
            onClick={() => {
              setOpen(false)
              dismiss()
            }}
          >
            {t("dismiss")}
          </Button>
        }
      >
        <ol className="flex flex-col gap-1">
          {ONBOARDING_STEPS.map((step) => {
            const stepDone = progress[step]
            return (
              <li key={step}>
                <Link
                  href={STEP_HREFS[step]}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                      stepDone
                        ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-black"
                        : "border-black/20 dark:border-white/25"
                    }`}
                  >
                    {stepDone && <Check aria-hidden className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={stepDone ? "text-zinc-500 line-through dark:text-zinc-400" : "font-medium text-black dark:text-zinc-50"}>
                      {t(`steps.${step}.title`)}
                    </span>
                    {!stepDone && <span className="text-xs text-zinc-500 dark:text-zinc-400">{t(`steps.${step}.hint`)}</span>}
                  </span>
                  <span className="sr-only">{stepDone ? t("stepDone") : t("stepToDo")}</span>
                  {!stepDone && <ArrowRight aria-hidden className="size-4 shrink-0 text-zinc-400 group-hover:text-black dark:group-hover:text-zinc-50" />}
                </Link>
              </li>
            )
          })}
        </ol>
      </Modal>
    </>
  )
}
