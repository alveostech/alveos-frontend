"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { AuthLayout } from "@/app/_components/auth-layout/AuthLayout"
import { Button } from "@/app/_components/button/Button"
import { PasswordInput } from "@/app/_components/input/PasswordInput"

// Same rule as the API (resetPassword)
const MIN_PASSWORD_LENGTH = 8

// Why a link can't be used, as the API says (`resetPassword` 404)
type InvalidReason = "NOT_FOUND" | "EXPIRED" | "ALREADY_USED"

const reasonOf = (data: unknown): InvalidReason => (data as { reason?: InvalidReason }).reason ?? "NOT_FOUND"

const LINK_CLASS = "font-medium text-black underline-offset-4 hover:underline dark:text-zinc-50"

/** Where a reset link lands: a new password, then signed in (every other session ends). */
const ResetPasswordPage = () => {
  const t = useTranslations("resetPassword")
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<"tooMany" | "failed" | null>(null)
  const [invalid, setInvalid] = useState<InvalidReason | null>(null)

  const backToLogin = <Link href="/login" className={LINK_CLASS}>{t("backToLogin")}</Link>

  // The link is only checked on submit: there's nothing to show about it before
  if (invalid) {
    return (
      <AuthLayout
        title={t(`invalid.${invalid}.title`)}
        description={t(`invalid.${invalid}.body`)}
        footer={
          invalid === "ALREADY_USED"
            ? backToLogin
            : <Link href="/forgot-password" className={LINK_CLASS}>{t("requestNewLink")}</Link>
        }
      />
    )
  }

  const passwordError = showErrors && password.length < MIN_PASSWORD_LENGTH && t("errors.tooShort", { min: MIN_PASSWORD_LENGTH })
  const confirmationError = showErrors && confirmation !== password && t("errors.mismatch")

  const handleSubmit = async(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH || confirmation !== password) {
      setShowErrors(true)
      return
    }
    setSubmitting(true)
    setError(null)

    try {
      const code = new URLSearchParams(window.location.search).get("code") ?? ""
      const { status, data } = await client.auth.resetPassword({ code, password })
      // a missing code is a NOT_FOUND one too
      if (status === 404) {
        setInvalid(reasonOf(data))
        return
      }
      if (status !== 200) {
        setError(status === 429 ? "tooMany" : "failed")
        setSubmitting(false)
        return
      }
    } catch {
      setError("failed")
      setSubmitting(false)
      return
    }

    // signed in by the reset: stays "submitting" while the dashboard loads
    router.push("/dashboard")
    router.refresh()
  }

  return (
    <AuthLayout title={t("title")} description={t("description")} footer={backToLogin}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <PasswordInput
          id="reset-password-new"
          size="lg"
          label={t("password")}
          autoComplete="new-password"
          required
          autoFocus
          caption={t("passwordHint", { min: MIN_PASSWORD_LENGTH })}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={passwordError}
        />
        <PasswordInput
          id="reset-password-confirm"
          size="lg"
          label={t("confirmPassword")}
          autoComplete="new-password"
          required
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={confirmationError}
        />

        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400">
            {t(`errors.${error}`)}
          </p>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {t("submit")}
        </Button>
      </form>
    </AuthLayout>
  )
}

export default ResetPasswordPage
