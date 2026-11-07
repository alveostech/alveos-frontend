"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import type { RecordingSpeaker } from "@/app/_lib/recordings/recordings"

// as the API's MAX_SPEAKER_NAME_LENGTH
const MAX_NAME_LENGTH = 80

type SpeakerNamesModalProps = {
  open: boolean
  onClose: () => void
  /** The recording's, named under the title. */
  fileName: string
  speakers: RecordingSpeaker[]
  /** Saves the names (`null`: back to the suggestion); whether they were saved. The modal closes once they are. */
  onSave: (names: { label: string, name: string | null }[]) => Promise<boolean>
}

/**
 * Names the speakers of a transcribed recording: each one with who they seem to be, its field filled with
 * the name it goes by (given, else suggested). Optional: unnamed speakers keep the suggestion, or "Speaker N".
 */
export const SpeakerNamesModal = ({ open, onClose, fileName, speakers, onSave }: SpeakerNamesModalProps) => {
  const t = useTranslations("speakerNames")
  const tDialog = useTranslations("dialog")
  const [names, setNames] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  // Starts from the saved names on each opening: the modal stays mounted between them.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setNames(Object.fromEntries(speakers.map((speaker) => [speaker.label, speaker.name ?? speaker.suggestedName ?? ""])))
      setFailed(false)
    }
  }

  const save = async() => {
    setSaving(true)
    setFailed(false)
    // an empty field, or the suggestion left as it is, goes back to the suggestion
    const saved = await onSave(speakers.map((speaker) => {
      const name = names[speaker.label]?.trim() ?? ""
      return { label: speaker.label, name: name && name !== speaker.suggestedName ? name : null }
    }))
    setSaving(false)
    if (saved) {
      onClose()
    } else {
      setFailed(true)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("description", { name: fileName })}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {tDialog("cancel")}
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {t("save")}
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4">
        {speakers.map((speaker, index) => (
          <Input
            key={speaker.label}
            label={t("speaker", { number: index + 1 })}
            description={speaker.hint}
            placeholder={t("placeholder", { number: index + 1 })}
            maxLength={MAX_NAME_LENGTH}
            value={names[speaker.label] ?? ""}
            onChange={(event) => setNames((current) => ({ ...current, [speaker.label]: event.target.value }))}
          />
        ))}
        {failed && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t("saveFailed")}</p>}
      </div>
    </Modal>
  )
}
