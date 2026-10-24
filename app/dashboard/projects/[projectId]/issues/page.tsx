import { useTranslations } from "next-intl"
import { PlaceholderPanel } from "@/app/_components/placeholder-panel/PlaceholderPanel"

// Placeholder: the project's issues tab comes next.
const ProjectIssuesPage = () => {
  const t = useTranslations("project.placeholders")
  return <PlaceholderPanel message={t("issues")} />
}

export default ProjectIssuesPage
