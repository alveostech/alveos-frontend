"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Archive, CircleCheck, MoreHorizontal, RotateCcw, Settings } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { ConsequenceList } from "@/app/_components/consequence-card/ConsequenceCard"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Modal } from "@/app/_components/dialog/Modal"
import { Menu } from "@/app/_components/menu/Menu"
import { useProjectArchiveConsequences } from "@/app/_lib/issues/project-archive"
import { saveProject } from "@/app/_lib/issues/projects-api"
import type { ProjectSummary } from "@/app/_lib/issues/types"
import { useCanManageProject } from "@/app/_lib/issues/use-projects"

type ArchiveModalProps = {
  project: ProjectSummary
  open: boolean
  onClose: () => void
  onConfirm: () => void
  saving: boolean
  failed: boolean
}

/** Archiving from a card: the same consequences as in the project's settings, before confirming. Mounted only while asked, so its counts load then. */
const ProjectArchiveModal = ({ project, open, onClose, onConfirm, saving, failed }: ArchiveModalProps) => {
  const t = useTranslations("project.settings.archive")
  const tProject = useTranslations("project")
  const consequences = useProjectArchiveConsequences(project)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("impact.title", { project: project.name })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{t("impact.cancel")}</Button>
          <Button variant="danger" icon={Archive} loading={saving} onClick={onConfirm}>{t("impact.confirm", { project: project.name })}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <ConsequenceList items={consequences} />
        {failed && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{tProject("saveError")}</p>}
      </div>
    </Modal>
  )
}

/**
 * The "⋯" of a project card, for whoever manages the project (its admins, the lead department's admins and org
 * admins): its settings, complete or reopen it, archive it. Nothing for everyone else. Deleting stays in
 * Organization > Projects > Archived: only an archived project can be deleted, and those aren't on the cards.
 */
export const ProjectCardMenu = ({ project }: { project: ProjectSummary }) => {
  const t = useTranslations("projectCardMenu")
  const tArchive = useTranslations("project.settings.archive")
  const router = useRouter()
  const canManage = useCanManageProject(project)
  const [completeOpen, setCompleteOpen] = useState(false)
  // kept mounted through the exit animation once asked
  const [archiveAsked, setArchiveAsked] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  if (!canManage) {
    return null
  }

  // the lists reload on their own once it's saved (projects-api tells them)
  const setStatus = async(status: ProjectSummary["status"]) => {
    setSaving(true)
    setFailed(false)
    const saved = await saveProject(project.id, { status })
    setSaving(false)
    setFailed(!saved)
    return saved !== null
  }

  const completed = project.status === "COMPLETED"

  return (
    <>
      <Menu
        id={`project-card-menu-${project.id}`}
        align="end"
        trigger={{ variant: "ghost", size: "sm", square: true, icon: MoreHorizontal, "aria-label": t("label", { name: project.name }) }}
        items={[
          { id: "settings", label: t("settings"), icon: Settings, onSelect: () => router.push(`/dashboard/projects/${project.id}/settings`) },
          completed
            ? { id: "reopen", label: t("reopen"), icon: RotateCcw, onSelect: () => void setStatus("ACTIVE") }
            : { id: "complete", label: t("complete"), icon: CircleCheck, onSelect: () => setCompleteOpen(true) },
          {
            id: "archive",
            label: t("archive"),
            icon: Archive,
            danger: true,
            onSelect: () => {
              setFailed(false)
              setArchiveAsked(true)
              setArchiveOpen(true)
            },
          },
        ]}
      />
      <ConfirmModal
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        onConfirm={() => {
          void setStatus("COMPLETED").then((saved) => saved && setCompleteOpen(false))
        }}
        loading={saving}
        error={failed && completeOpen ? t("saveError") : undefined}
        title={tArchive("completeModal.title", { project: project.name })}
        confirmLabel={tArchive("completeModal.confirm")}
        confirmIcon={CircleCheck}
      >
        <p>{tArchive("completeModal.body")}</p>
      </ConfirmModal>
      {archiveAsked && (
        <ProjectArchiveModal
          project={project}
          open={archiveOpen}
          onClose={() => setArchiveOpen(false)}
          saving={saving}
          failed={failed}
          onConfirm={() => {
            void setStatus("ARCHIVED").then((saved) => saved && setArchiveOpen(false))
          }}
        />
      )}
    </>
  )
}
