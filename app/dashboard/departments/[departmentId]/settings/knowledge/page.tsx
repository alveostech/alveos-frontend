"use client"

import { KnowledgeExplorer } from "@/app/_components/knowledge-explorer/KnowledgeExplorer"
import { OrganizationKnowledgeLink } from "@/app/_components/knowledge-explorer/OrganizationKnowledgeLink"
import { useDepartment } from "../../department-context"

// The department's own space only: organization knowledge is managed from the
// knowledge base, linked under the tree.
const DepartmentKnowledgePage = () => {
  const { department, membership } = useDepartment()

  return (
    <KnowledgeExplorer
      organizationId={department.organizationId}
      spaces={[{ departmentId: department.id, projectId: null, name: department.name }]}
      membership={membership}
      treeFooter={<OrganizationKnowledgeLink />}
    />
  )
}

export default DepartmentKnowledgePage
