"use client"

import { useTranslations } from "next-intl"
import { IssueFilterBar } from "@/app/_components/issue-filter-bar/IssueFilterBar"

// The chips have no options yet: departments and priorities are not wired up.
export const MyWorkFilters = () => {
  const t = useTranslations("issueFilters")
  return (
    <IssueFilterBar
      id="my-work-filter"
      filters={[
        { id: "department", label: t("departmentAll"), items: [] },
        { id: "priority", label: t("priorityAny"), items: [] },
      ]}
    />
  )
}
