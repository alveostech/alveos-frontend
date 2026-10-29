"use client"

import { useState, type ReactNode } from "react"
import { Archive, ArchiveRestore, CircleCheck, RotateCcw } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { ConsequenceCard, type Consequence } from "@/app/_components/consequence-card/ConsequenceCard"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingRow } from "@/app/_components/setting-row/SettingRow"
import { useProjectOverview } from "@/app/_lib/issues/use-project-overview"
import { useProject } from "../../project-context"

// Same as the API will keep an archived project.
const RESTORE_DAYS = 90

const strong = (chunks: ReactNode) => <strong className="font-semibold text-black dark:text-zinc-50">{chunks}</strong>

/**
 * Closing the project: completed (still listed, members keep access) or archived (hidden,
 * nothing deleted, restorable). In memory only until the API has projects.
 */
const ProjectArchiveSettingsPage = () => {
  const t = useTranslations("project.settings.archive")
  const format = useFormatter()
  const { project, updateProject } = useProject()
  // per-department issue counts, as the Overview shows them
  const { data: overview } = useProjectOverview(project)
  const [completeOpen, setCompleteOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const lead = project.leadDepartment
  const archived = project.status === "archived"
  const completed = project.status === "completed"
  const total = project.issueCounts.OPEN + project.issueCounts.WAITING + project.issueCounts.DONE
  const open = project.issueCounts.OPEN + project.issueCounts.WAITING
  const others = project.departments.filter(({ id }) => id !== lead.id)
  const moveArticles = project.knowledge.archivedArticles === "leadDepartment"

  const setStatus = (status: typeof project.status) => updateProject({ ...project, status })

  const consequences: Consequence[] = [
    {
      id: "issues",
      tone: "kept",
      content: t.rich("impact.issues", {
        count: total,
        split: format.list(
          (overview?.progress ?? []).map(({ department, counts }) =>
            t("impact.departmentCount", { count: counts.OPEN + counts.WAITING + counts.DONE, department: department.name })),
          { type: "unit" },
        ),
        strong,
      }),
    },
    ...(open > 0 ? [{ id: "open", tone: "lost" as const, content: t.rich("impact.open", { count: open, strong }) }] : []),
    {
      id: "members",
      tone: "lost",
      content: others.length
        ? t("impact.membersOthers", { departments: format.list(others.map(({ name }) => name)) })
        : t("impact.members"),
    },
    ...project.knowledge.articles.filter((article) => article.writtenInProject).map((article) => ({
      id: `article-${article.id}`,
      tone: "kept" as const,
      content: t.rich(moveArticles ? "impact.articleMoves" : "impact.articleStays", {
        title: article.title,
        draft: String(article.status === "draft"),
        department: lead.name,
        strong,
      }),
    })),
    { id: "restore", tone: "kept", content: t("impact.restore", { days: RESTORE_DAYS }) },
  ]

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("subtitle")}</span>
      </div>

      <SectionCard title={t("close.title")}>
        <SettingRow
          label={t("close.complete.label")}
          description={completed ? t("close.complete.done") : t("close.complete.description")}
        >
          {completed ? (
            <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setStatus("active")}>
              {t("close.complete.reopen")}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" disabled={archived} onClick={() => setCompleteOpen(true)}>
              {t("close.complete.action")}
            </Button>
          )}
        </SettingRow>
        <SettingRow
          label={t("close.archive.label")}
          description={archived ? t("close.archive.done", { days: RESTORE_DAYS }) : t("close.archive.description")}
        >
          {archived ? (
            <Button variant="secondary" size="sm" icon={ArchiveRestore} onClick={() => setStatus("active")}>
              {t("close.archive.restore")}
            </Button>
          ) : (
            <Button variant="danger" size="sm" disabled={archiveOpen} onClick={() => setArchiveOpen(true)}>
              {t("close.archive.action")}
            </Button>
          )}
        </SettingRow>
      </SectionCard>

      {archiveOpen && !archived && (
        <ConsequenceCard
          title={t("impact.title", { project: project.name })}
          items={consequences}
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setArchiveOpen(false)}>
                {t("impact.cancel")}
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={Archive}
                onClick={() => {
                  setStatus("archived")
                  setArchiveOpen(false)
                }}
              >
                {t("impact.confirm", { project: project.name })}
              </Button>
            </>
          }
        />
      )}

      <ConfirmModal
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        onConfirm={() => {
          setStatus("completed")
          setCompleteOpen(false)
        }}
        title={t("completeModal.title", { project: project.name })}
        confirmLabel={t("completeModal.confirm")}
        confirmIcon={CircleCheck}
      >
        <p>{t("completeModal.body")}</p>
      </ConfirmModal>
    </div>
  )
}

export default ProjectArchiveSettingsPage
