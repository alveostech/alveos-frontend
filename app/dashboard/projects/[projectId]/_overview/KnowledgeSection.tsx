import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"

// The project has a knowledge space of its own, in the Knowledge tab. A block of the About card, above Access.
export const KnowledgeSection = ({ projectId }: { projectId: number }) => {
  const t = useTranslations("project.knowledge")
  return (
    <div className="flex flex-col gap-2 border-t border-black/8 pt-4 dark:border-white/[.145]">
      <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{t("title")}</h3>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("description")}</p>
      <Link
        href={`/dashboard/projects/${projectId}/knowledge`}
        className="group inline-flex items-center gap-1.5 self-start text-sm font-medium text-black hover:underline dark:text-zinc-50"
      >
        {t("open")}
        <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  )
}
