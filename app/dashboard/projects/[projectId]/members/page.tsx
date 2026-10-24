import { useTranslations } from "next-intl"
import { PlaceholderPanel } from "@/app/_components/placeholder-panel/PlaceholderPanel"

// Placeholder: the project's members tab comes next.
const ProjectMembersPage = () => {
  const t = useTranslations("project.placeholders")
  return <PlaceholderPanel message={t("members")} />
}

export default ProjectMembersPage
