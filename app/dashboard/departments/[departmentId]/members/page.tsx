"use client"

import { DepartmentMembersManager } from "@/app/_components/department-members-manager/DepartmentMembersManager"
import { useDepartment } from "../department-context"

// The layout has already loaded the department and checked access.
const DepartmentMembersPage = () => {
  const { department, refreshMemberCount } = useDepartment()
  return <DepartmentMembersManager department={department} onMembersChanged={refreshMemberCount} narrowTable />
}

export default DepartmentMembersPage
