"use client"

import { useState, type FormEvent } from "react"
import { Check, KeyRound, LogOut } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { AvatarColor } from "@/app/_components/avatar/Avatar"
import { AvatarColorPicker } from "@/app/_components/avatar/AvatarColorPicker"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { LocaleSwitcher } from "@/app/_components/locale-switcher/LocaleSwitcher"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { useSession } from "@/app/_providers/session-provider"

// Same rule as the API (signup and changeMyPassword).
const MIN_PASSWORD_LENGTH = 8

const SUCCESS_CLASS = "flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400"
const ERROR_CLASS = "text-sm text-red-600 dark:text-red-400"

type ProfileSettingsProps = {
  /** Unexpired sessions, the current one included; `null` while loading. */
  activeSessions: number | null
  /** Called once sessions ended, so the counts reload. */
  onSessionsEnded: () => void
}

export const ProfileSettings = ({ activeSessions, onSessionsEnded }: ProfileSettingsProps) => {
  const t = useTranslations("profile.settings")

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <NameCard />
      <PasswordCard onSessionsEnded={onSessionsEnded} />
      <ReportCard title={t("language.title")} description={t("language.description")}>
        <div className="max-w-xs">
          <LocaleSwitcher variant="select" id="profile-language" />
        </div>
      </ReportCard>
      <SessionsCard activeSessions={activeSessions} onSessionsEnded={onSessionsEnded} />
    </div>
  )
}

const NameCard = () => {
  const t = useTranslations("profile.settings")
  const { user, refresh } = useSession()
  const [name, setName] = useState(user?.name ?? "")
  const [avatarColor, setAvatarColor] = useState<AvatarColor>(user?.avatarColor ?? "BLUE")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<"saved" | "failed" | null>(null)

  // The session can arrive after the first render: take its values until they're edited.
  const [syncedUser, setSyncedUser] = useState(user)
  if (user !== syncedUser) {
    setSyncedUser(user)
    if (name === (syncedUser?.name ?? "")) {
      setName(user?.name ?? "")
    }
    if (avatarColor === (syncedUser?.avatarColor ?? "BLUE")) {
      setAvatarColor(user?.avatarColor ?? "BLUE")
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim()) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    setResult(null)
    void client.users
      .updateMyProfile({ name: name.trim(), avatarColor })
      .then(({ status }) => {
        if (status !== 200) {
          setResult("failed")
          return
        }
        setResult("saved")
        // the sidebar and the header show the new name
        refresh()
      })
      .catch(() => setResult("failed"))
      .finally(() => setSaving(false))
  }

  return (
    <ReportCard title={t("name.title")} description={t("name.description")}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="profile-name"
          label={t("name.nameLabel")}
          required
          maxLength={255}
          autoComplete="name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setResult(null)
          }}
          error={showErrors && !name.trim() && t("name.nameRequired")}
        />
        <AvatarColorPicker
          name="profile-avatar-color"
          personName={name.trim() || user?.name || ""}
          value={avatarColor}
          onChange={(color) => {
            setAvatarColor(color)
            setResult(null)
          }}
        />
        <Input
          id="profile-email"
          type="email"
          label={t("name.emailLabel")}
          value={user?.email ?? ""}
          readOnly
          disabled
          caption={t("name.emailHint")}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" loading={saving}>
            {t("name.save")}
          </Button>
          {result === "saved" && (
            <p role="status" className={SUCCESS_CLASS}>
              <Check size={14} aria-hidden="true" />
              {t("name.saved")}
            </p>
          )}
          {result === "failed" && (
            <p role="alert" className={ERROR_CLASS}>
              {t("saveError")}
            </p>
          )}
        </div>
      </form>
    </ReportCard>
  )
}

const PasswordCard = ({ onSessionsEnded }: { onSessionsEnded: () => void }) => {
  const t = useTranslations("profile.settings")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ kind: "changed", endedSessions: number } | { kind: "wrongCurrent" | "failed" } | null>(null)

  const currentError = showErrors && !currentPassword && t("password.currentRequired")
  const newError = showErrors && newPassword.length < MIN_PASSWORD_LENGTH && t("password.tooShort", { min: MIN_PASSWORD_LENGTH })
  const confirmationError = showErrors && confirmation !== newPassword && t("password.mismatch")

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!currentPassword || newPassword.length < MIN_PASSWORD_LENGTH || confirmation !== newPassword) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    setResult(null)
    void client.users
      .changeMyPassword({ currentPassword, newPassword })
      .then(({ status, data }) => {
        if (status === 400) {
          setResult({ kind: "wrongCurrent" })
          return
        }
        if (status !== 200) {
          setResult({ kind: "failed" })
          return
        }
        setResult({ kind: "changed", endedSessions: data.endedSessions })
        setCurrentPassword("")
        setNewPassword("")
        setConfirmation("")
        setShowErrors(false)
        onSessionsEnded()
      })
      .catch(() => setResult({ kind: "failed" }))
      .finally(() => setSaving(false))
  }

  return (
    <ReportCard title={t("password.title")} description={t("password.description")}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="profile-current-password"
          type="password"
          label={t("password.currentLabel")}
          required
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          error={currentError || (result?.kind === "wrongCurrent" && t("password.wrongCurrent"))}
        />
        <Input
          id="profile-new-password"
          type="password"
          label={t("password.newLabel")}
          required
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          caption={t("password.newHint", { min: MIN_PASSWORD_LENGTH })}
          error={newError}
        />
        <Input
          id="profile-confirm-password"
          type="password"
          label={t("password.confirmLabel")}
          required
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={confirmationError}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" icon={KeyRound} loading={saving}>
            {t("password.save")}
          </Button>
          {result?.kind === "changed" && (
            <p role="status" className={SUCCESS_CLASS}>
              <Check size={14} aria-hidden="true" />
              {t("password.changed", { count: result.endedSessions })}
            </p>
          )}
          {result?.kind === "failed" && (
            <p role="alert" className={ERROR_CLASS}>
              {t("saveError")}
            </p>
          )}
        </div>
      </form>
    </ReportCard>
  )
}

const SessionsCard = ({ activeSessions, onSessionsEnded }: ProfileSettingsProps) => {
  const t = useTranslations("profile.settings")
  const [ending, setEnding] = useState(false)
  const [result, setResult] = useState<{ kind: "ended", count: number } | { kind: "failed" } | null>(null)

  const otherSessions = activeSessions === null ? null : Math.max(activeSessions - 1, 0)

  const endOthers = () => {
    setEnding(true)
    setResult(null)
    void client.users
      .endMyOtherSessions({})
      .then(({ status, data }) => {
        if (status !== 200) {
          setResult({ kind: "failed" })
          return
        }
        setResult({ kind: "ended", count: data.endedSessions })
        onSessionsEnded()
      })
      .catch(() => setResult({ kind: "failed" }))
      .finally(() => setEnding(false))
  }

  return (
    <ReportCard title={t("sessions.title")} description={t("sessions.description")}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          {otherSessions === null ? t("sessions.loading") : t("sessions.others", { count: otherSessions })}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            icon={LogOut}
            loading={ending}
            disabled={!otherSessions}
            onClick={endOthers}
          >
            {t("sessions.endOthers")}
          </Button>
          {result?.kind === "ended" && (
            <p role="status" className={SUCCESS_CLASS}>
              <Check size={14} aria-hidden="true" />
              {t("sessions.ended", { count: result.count })}
            </p>
          )}
          {result?.kind === "failed" && (
            <p role="alert" className={ERROR_CLASS}>
              {t("saveError")}
            </p>
          )}
        </div>
      </div>
    </ReportCard>
  )
}
