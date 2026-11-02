"use client"

import { useState } from "react"
import { FolderInput } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Select } from "@/app/_components/input/Select"
import { descendantFolderIds, folderPath } from "@/app/_lib/knowledge/folders"
import type { KnowledgeFolder, KnowledgeSpace } from "@/app/_lib/knowledge/types"
import { SpaceVisibility } from "./SpaceVisibility"

// The Select's value for the space's root (folder ids are numbers)
const ROOT = "root"

type MoveModalProps = {
  open: boolean
  /** What moves: a folder (with everything inside it) or an item. */
  target: { kind: "folder", folder: KnowledgeFolder } | { kind: "item", name: string, folderId: number | null } | null
  /** The space it lives in: things only move within their space, which decides who sees them. */
  space: KnowledgeSpace
  /** The space's folders, the destinations. */
  folders: KnowledgeFolder[]
  saving?: boolean
  /** "nameTaken": a folder with the same name is already there. */
  saveError?: "nameTaken" | "failed" | null
  onClose: () => void
  onMove: (folderId: number | null) => void
}

/** Moves a folder or an item to another folder of the same space, or to its root. */
export const MoveModal = ({ open, target, space, folders, saving = false, saveError = null, onClose, onMove }: MoveModalProps) => {
  const t = useTranslations("knowledgeExplorer")
  const current = target === null ? null : target.kind === "folder" ? target.folder.parentId : target.folderId
  const [destination, setDestination] = useState(ROOT)

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setDestination(current === null ? ROOT : String(current))
    }
  }

  // a folder can't go inside itself or its subfolders
  const excluded = new Set(target?.kind === "folder" ? descendantFolderIds(folders, target.folder.id) : [])
  const options = [
    { value: ROOT, label: t("moveModal.root", { space: space.name }) },
    ...folders
      .filter((folder) => !excluded.has(folder.id))
      .map((folder) => ({ value: String(folder.id), label: folderPath(folders, folder.id).map(({ name }) => name).join(" / ") }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ]
  const destinationId = destination === ROOT ? null : Number(destination)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("moveModal.title", { name: target === null ? "" : target.kind === "folder" ? target.folder.name : target.name })}
      description={<SpaceVisibility space={space} />}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button icon={FolderInput} loading={saving} disabled={destinationId === current} onClick={() => onMove(destinationId)}>
            {t("moveModal.submit")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Select
          id="knowledge-move-destination"
          label={t("moveModal.destination")}
          options={options}
          value={destination}
          onChange={setDestination}
          searchable
        />
        {saveError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {saveError === "nameTaken" ? t("moveModal.nameTaken") : t("moveModal.saveError")}
          </p>
        )}
      </div>
    </Modal>
  )
}
