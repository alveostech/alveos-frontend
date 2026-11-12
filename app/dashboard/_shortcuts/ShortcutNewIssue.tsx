"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { NewIssueModal } from "@/app/_components/new-issue-modal/NewIssueModal"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useOrganizationPeople } from "@/app/_lib/issues/use-organization-people"

/**
 * The New issue dialog opened from the keyboard, on any page. Mounted on the first use, so the pages that
 * never use it don't load what it needs. With no department to create in, it sends to where they're made.
 */
export const ShortcutNewIssue = ({ open, onClose }: { open: boolean, onClose: () => void }) => {
  const router = useRouter()
  const followerCandidates = useOrganizationPeople()
  // `null` while the list loads: the dialog opens once it's there
  const reachable = useReachableDepartments()
  const departments = reachable && [...reachable].sort((a, b) => a.name.localeCompare(b.name))
  const none = open && departments?.length === 0

  useEffect(() => {
    if (none) {
      onClose()
      router.push("/dashboard/departments")
    }
  }, [none, onClose, router])

  if (!departments || departments.length === 0) {
    return null
  }

  return <NewIssueModal open={open} onClose={onClose} departments={departments} followerCandidates={followerCandidates} />
}
