"use client"

import { useState } from "react"
import { useDebouncedValue } from "@/app/_hooks/use-debounced-value"
import { useProjectDetail, useProjects } from "./use-projects"

/**
 * What a Project chip offers: the projects the user can reach (those they're in or supervise),
 * searched on the server since the listing stops at one page. The picked project is loaded on its
 * own too, as it may not be among the results, e.g. when it comes from the URL.
 */
export const useProjectChipOptions = (pickedId: number | null) => {
  const [search, setSearch] = useState("")
  const { projects } = useProjects("visible", { search: useDebouncedValue(search) })
  const { project } = useProjectDetail(pickedId)

  return {
    projects: projects ?? [],
    picked: projects?.find(({ id }) => id === pickedId) ?? project,
    onSearch: setSearch,
  }
}

export type ProjectChipOptions = ReturnType<typeof useProjectChipOptions>
