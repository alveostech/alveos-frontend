"use client"

import { KnowledgeExplorer } from "@/app/_components/knowledge-explorer/KnowledgeExplorer"
import { OrganizationKnowledgeLink } from "@/app/_components/knowledge-explorer/OrganizationKnowledgeLink"
import { ProjectKnowledgeSuggestions } from "@/app/_components/project-knowledge-suggestions/ProjectKnowledgeSuggestions"
import { useSession } from "@/app/_providers/session-provider"
import { useProject } from "../project-context"

// The project's own space only: whoever sees the project reads and writes it, until it's archived.
// Organization knowledge is in the knowledge base, linked under the tree.
const ProjectKnowledgePage = () => {
  const { project } = useProject()
  const { memberships, activeOrganizationId } = useSession()
  const membership = memberships.find((m) => m.organizationId === activeOrganizationId)
  const writable = project.status !== "ARCHIVED"

  if (!membership) {
    return null
  }

  return (
    <div className="flex flex-col gap-4">
      <ProjectKnowledgeSuggestions projectId={project.id} enabled={writable} />
      <KnowledgeExplorer
        organizationId={membership.organizationId}
        spaces={[{ departmentId: null, projectId: project.id, name: project.name, writable }]}
        membership={membership}
        treeFooter={<OrganizationKnowledgeLink />}
      />
    </div>
  )
}

export default ProjectKnowledgePage
