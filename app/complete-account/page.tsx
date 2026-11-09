"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { AuthLayout } from "@/app/_components/auth-layout/AuthLayout"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { PasswordInput } from "@/app/_components/input/PasswordInput"

// Same rule as the API (completeAccount)
const MIN_PASSWORD_LENGTH = 8

type Invite = { email: string, name: string, organizations: { id: number, name: string }[], staff: boolean }

// Why a link can't be used, as the API says (`getInvite`/`completeAccount` 404)
type InvalidReason = "NOT_FOUND" | "EXPIRED" | "ALREADY_USED"

type InviteState =
  | { kind: "loading" }
  | { kind: "ready", code: string, invite: Invite }
  | { kind: "invalid", reason: InvalidReason }
  | { kind: "error" }

const reasonOf = (data: unknown): InvalidReason => (data as { reason?: InvalidReason }).reason ?? "NOT_FOUND"

const LINK_CLASS = "font-medium text-black underline-offset-4 hover:underline dark:text-zinc-50"

/** Where an invited person finishes their account: name, password, then straight into the dashboard. */
const CompleteAccountPage = () => {
  const t = useTranslations("completeAccount")
  const router = useRouter()
  const [state, setState] = useState<InviteState>({ kind: "loading" })
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<"tooMany" | "failed" | null>(null)

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code") ?? ""
    let cancelled = false

    void client.auth
      .getInvite({ code })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status === 200) {
          setState({ kind: "ready", code, invite: data })
          setName(data.name)
        } else {
          setState(status === 404 || status === 400 ? { kind: "invalid", reason: reasonOf(data) } : { kind: "error" })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ kind: "error" })
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (state.kind === "loading") {
    return <AuthLayout title={t("loadingTitle")} />
  }

  if (state.kind === "invalid" || state.kind === "error") {
    return (
      <AuthLayout
        title={state.kind === "error" ? t("errorTitle") : t(`invalid.${state.reason}.title`)}
        description={state.kind === "error" ? t("errorBody") : t(`invalid.${state.reason}.body`)}
        footer={<Link href="/login" className={LINK_CLASS}>{t("goToLogin")}</Link>}
      />
    )
  }

  const { code, invite } = state
  // what they're invited to: organizations, the Alveos staff, or both
  const description = ({ organizations, staff }: Invite) => {
    const names = organizations.map((organization) => organization.name).join(", ")
    if (!staff) {
      // signed up: invited nowhere yet
      return organizations.length > 0 ? t("description", { organizations: names }) : t("signUpDescription")
    }
    return organizations.length > 0 ? t("staffAndOrganizationsDescription", { organizations: names }) : t("staffDescription")
  }

  const nameError = showErrors && !name.trim() && t("errors.nameRequired")
  const passwordError = showErrors && password.length < MIN_PASSWORD_LENGTH && t("errors.tooShort", { min: MIN_PASSWORD_LENGTH })
  const confirmationError = showErrors && confirmation !== password && t("errors.mismatch")

  const handleSubmit = async(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || password.length < MIN_PASSWORD_LENGTH || confirmation !== password) {
      setShowErrors(true)
      return
    }
    setSubmitting(true)
    setSubmitError(null)

    try {
      const { status, data } = await client.auth.completeAccount({ code, name: name.trim(), password })
      if (status === 404) {
        // used or expired meanwhile (e.g. completed in another tab)
        setState({ kind: "invalid", reason: reasonOf(data) })
        return
      }
      if (status !== 200) {
        setSubmitError(status === 429 ? "tooMany" : "failed")
        setSubmitting(false)
        return
      }
    } catch {
      setSubmitError("failed")
      setSubmitting(false)
      return
    }

    // signed in by completing: stays "submitting" while the dashboard loads.
    // Staff in no organization have nothing to do on the organization dashboard
    router.push(invite.staff && invite.organizations.length === 0 ? "/dashboard/staff" : "/dashboard")
    router.refresh()
  }

  return (
    <AuthLayout
      title={t("title")}
      description={description(invite)}
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input id="complete-account-email" type="email" size="lg" label={t("email")} value={invite.email} readOnly disabled />
        <Input
          id="complete-account-name"
          size="lg"
          label={t("name")}
          autoComplete="name"
          required
          maxLength={255}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={nameError}
        />
        <PasswordInput
          id="complete-account-password"
          size="lg"
          label={t("password")}
          autoComplete="new-password"
          required
          caption={t("passwordHint", { min: MIN_PASSWORD_LENGTH })}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={passwordError}
        />
        <PasswordInput
          id="complete-account-confirm"
          size="lg"
          label={t("confirmPassword")}
          autoComplete="new-password"
          required
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={confirmationError}
        />

        {submitError && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400">
            {t(`errors.${submitError}`)}
          </p>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {t("submit")}
        </Button>
      </form>
    </AuthLayout>
  )
}

export default CompleteAccountPage
