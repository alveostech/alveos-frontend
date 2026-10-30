"use client"

import { useState, type FormEvent } from "react"
import { Check, Save } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DateInput } from "@/app/_components/input/DateInput"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingRow } from "@/app/_components/setting-row/SettingRow"
import { useProject } from "../project-context"

const MAX_DESCRIPTION = 500

/**
 * The project's general settings: name, description and dates. The lead department shows here,
 * but never changes.
 */
const ProjectSettingsPage = () => {
  const t = useTranslations("project.settings.general")
  const tProject = useTranslations("project")
  const { project, saveChanges } = useProject()

  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description)
  // No start date saved: the project started the day it was created.
  const savedStart = project.startDate ?? project.createdAt
  const [start, setStart] = useState(savedStart)
  const [end, setEnd] = useState(project.endDate ?? "")
  const [showErrors, setShowErrors] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const trimmedName = name.trim()
  const trimmedDescription = description.trim()
  const nameError = trimmedName === "" ? t("nameRequired") : null
  const startError = start === "" ? t("startRequired") : null
  const endError = start !== "" && end !== "" && end < start ? t("endBeforeStart") : null
  const unchanged =
    trimmedName === project.name
    && trimmedDescription === project.description
    && start === savedStart
    && end === (project.endDate ?? "")

  const discard = () => {
    setName(project.name)
    setDescription(project.description)
    setStart(savedStart)
    setEnd(project.endDate ?? "")
    setShowErrors(false)
  }

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError || startError || endError) {
      setShowErrors(true)
      return
    }
    if (unchanged) {
      return
    }
    setSaving(true)
    setSaveFailed(false)
    const ok = await saveChanges({
      name: trimmedName,
      description: trimmedDescription,
      startDate: start,
      endDate: end || null,
    })
    setSaving(false)
    if (!ok) {
      setSaveFailed(true)
      return
    }
    setName(trimmedName)
    setDescription(trimmedDescription)
    setShowErrors(false)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(event)} className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("subtitle")}</span>
      </div>

      <SectionCard title={t("project")}>
        <SettingRow htmlFor="project-settings-name" label={t("name")} description={t("nameDescription")}>
          <div className="w-full sm:w-64">
            <Input
              id="project-settings-name"
              size="sm"
              required
              omitRequiredStar
              maxLength={255}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={showErrors && nameError}
            />
          </div>
        </SettingRow>

        <SettingRow htmlFor="project-settings-description" label={t("description")} description={t("descriptionHint")}>
          <div className="w-full sm:w-72">
            <Textarea
              id="project-settings-description"
              rows={2}
              maxLength={MAX_DESCRIPTION}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </SettingRow>

        <SettingRow label={t("dates")} description={t("datesDescription")}>
          <div className="flex flex-wrap items-start gap-2">
            <div className="w-40">
              <DateInput
                id="project-settings-start"
                size="sm"
                aria-label={t("start")}
                required
                value={start}
                onChange={setStart}
                error={showErrors && startError}
              />
            </div>
            <div className="w-40">
              <DateInput
                id="project-settings-end"
                size="sm"
                aria-label={t("end")}
                value={end}
                min={start || undefined}
                onChange={setEnd}
                error={showErrors && endError}
              />
            </div>
          </div>
        </SettingRow>

        <SettingRow label={t("leadDepartment")} description={t("leadDepartmentDescription")}>
          <span className="text-sm text-black dark:text-zinc-50">{project.leadDepartment.name}</span>
        </SettingRow>
      </SectionCard>

      <div className="flex items-center justify-end gap-2">
        {saveFailed && <p className="mr-auto text-sm text-red-600 dark:text-red-400">{tProject("saveError")}</p>}
        <Button variant="secondary" disabled={unchanged} onClick={discard}>
          {t("discard")}
        </Button>
        <Button type="submit" icon={saved ? Check : Save} disabled={unchanged && !saved} loading={saving}>
          {saved ? t("saved") : t("save")}
        </Button>
      </div>
    </form>
  )
}

export default ProjectSettingsPage
