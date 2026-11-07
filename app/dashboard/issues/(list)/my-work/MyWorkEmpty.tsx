"use client"

import { useRouter } from "next/navigation"
import { ArrowRight, Inbox, List, Plus, SquareCheck } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { EmptyState, EmptyStateCard } from "@/app/_components/empty-state/EmptyState"
import { NewIssueButton } from "@/app/_components/new-issue-modal/NewIssueButton"
import { useNeedsTriage } from "@/app/_lib/issues/use-needs-triage"

/** My work with nothing assigned: what the page is for, and work to pick up instead. */
export const MyWorkEmpty = () => {
  const t = useTranslations("issues.myWork.emptyState")
  const tTabs = useTranslations("issues.tabs")
  const tTriage = useTranslations("issues.triage")
  const router = useRouter()
  const { data: triage } = useNeedsTriage()
  const waiting = triage?.issues ?? []
  const departments = new Set(waiting.map(({ department }) => department.name))
  const [onlyDepartment] = departments

  // Until it's known (or if it can't be), what the page is for instead of a number.
  const triageDescription = () => {
    if (!triage) {
      return t("triageAbout")
    }
    if (!waiting.length) {
      return tTriage("empty")
    }
    return departments.size === 1
      ? t("triageInDepartment", { count: waiting.length, department: onlyDepartment })
      : t("triageInDepartments", { count: waiting.length })
  }

  return (
    <EmptyState fill icon={SquareCheck} title={t("title")} description={t("description")}>
      <EmptyStateCard
        icon={Inbox}
        title={tTabs("triage")}
        description={triageDescription()}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowRight}
            iconPosition="right"
            onClick={() => router.push("/dashboard/issues/triage")}
          >
            {t("openTriage")}
          </Button>
        }
      />
      <EmptyStateCard
        icon={List}
        title={t("browseTitle")}
        description={t("browseDescription")}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowRight}
            iconPosition="right"
            onClick={() => router.push("/dashboard/issues/all")}
          >
            {t("browseAction")}
          </Button>
        }
      />
      <EmptyStateCard
        icon={Plus}
        title={t("createTitle")}
        description={t("createDescription")}
        action={<NewIssueButton variant="secondary" icon={ArrowRight} iconPosition="right" />}
      />
    </EmptyState>
  )
}
