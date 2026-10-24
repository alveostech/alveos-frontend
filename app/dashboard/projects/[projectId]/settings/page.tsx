import { useTranslations } from "next-intl"
import { PlaceholderPanel } from "@/app/_components/placeholder-panel/PlaceholderPanel"

// Placeholder: the project's settings tab comes next.
const ProjectSettingsPage = () => {
  const t = useTranslations("project.placeholders")
  return <PlaceholderPanel message={t("settings")} />
}

export default ProjectSettingsPage
