import { usePathname } from "next/navigation"

/** The dashboard's areas Alvy's side panel knows, as keys of `alvyLauncher.pages`. */
export type AlvyPage = "projects" | "departments" | "issues" | "knowledge" | "insights" | "plugins" | "organization"

const AREAS: Record<string, AlvyPage> = {
  projects: "projects",
  departments: "departments",
  issues: "issues",
  "knowledge-base": "knowledge",
  insights: "insights",
  plugins: "plugins",
  organization: "organization",
}

/** The dashboard area on screen (`/dashboard/<area>/…`), `null` outside the ones above. */
export const useAlvyPage = (): AlvyPage | null => {
  const area = usePathname().split("/")[2]
  return (area && AREAS[area]) || null
}
