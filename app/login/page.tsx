"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { AuthLayout } from "@/app/_components/auth-layout/AuthLayout"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { PasswordInput } from "@/app/_components/input/PasswordInput"
import { safeNextPath } from "@/app/_lib/auth/safe-next-path"

type LoginError = "invalid" | "tooMany" | "network" | "failed"

const LINK_CLASS = "font-medium text-black underline-offset-4 hover:underline dark:text-zinc-50"

const LoginPage = () => {
  const t = useTranslations("login")
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<LoginError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const { status } = await client.auth.login({ email: email.trim(), password })
      if (status !== 200) {
        setError(status === 401 ? "invalid" : status === 429 ? "tooMany" : "failed")
        setSubmitting(false)
        return
      }
    } catch {
      // the API couldn't be reached at all
      setError("network")
      setSubmitting(false)
      return
    }

    // stays "submitting" while the next page loads
    router.push(safeNextPath(new URLSearchParams(window.location.search).get("next")))
    router.refresh()
  }

  return (
    <AuthLayout
      title={t("title")}
      description={t("description")}
      footer={(
        <>
          {t("noAccount")}{" "}
          <Link href="/sign-up" className={LINK_CLASS}>{t("signUp")}</Link>
        </>
      )}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          id="login-email"
          type="email"
          size="lg"
          label={t("email")}
          placeholder={t("emailPlaceholder")}
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <div className="flex flex-col gap-2">
          <PasswordInput
            id="login-password"
            size="lg"
            label={t("password")}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Link href="/forgot-password" className={`self-end text-sm ${LINK_CLASS}`}>
            {t("forgotPassword")}
          </Link>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400">
            {t(`errors.${error}`)}
          </p>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? t("submitting") : t("submit")}
        </Button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
