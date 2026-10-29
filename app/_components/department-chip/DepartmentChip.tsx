import { Chip } from "@/app/_components/chip/Chip"

// Departments have no colour of their own yet: each id gets one from this set, always the same.
const DOT_CLASSES = ["bg-violet-500", "bg-cyan-500", "bg-orange-500", "bg-emerald-500", "bg-pink-500", "bg-blue-500"]

/** The coloured dot standing for a department, e.g. in a list row without a chip around it. */
export const DepartmentDot = ({ departmentId }: { departmentId: number }) => (
  <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT_CLASSES[departmentId % DOT_CLASSES.length]}`} />
)

/** A department's name with a coloured dot, so rows from different departments tell apart at a glance. */
export const DepartmentChip = ({ department }: { department: { id: number, name: string } }) => (
  <Chip>
    <DepartmentDot departmentId={department.id} />
    {department.name}
  </Chip>
)
