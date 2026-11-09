"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { AuthLayout } from "@/app/_components/auth-layout/AuthLayout"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"

const LINK_CLASS = "font-medium text-black underline-offset-4 hover:underline dark:text-zinc-50"

/**
 * Asks for a name and an email; the emailed link opens /complete-account, where the password is set.
 * The answer never says whether the email already has an account (neither does the API).
 */
const SignUpPage = () => {
  const t = useTranslations("signUp")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<"tooMany" | "failed" | null>(null)

  const toLogin = (
    <>
      {t("haveAccount")}{" "}
      <Link href="/login" className={LINK_CLASS}>{t("login")}</Link>
    </>
  )

  const handleSubmit = async(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const { status } = await client.auth.signUp({ name: name.trim(), email: email.trim() })
      if (status === 200) {
        setSentTo(email.trim())
      } else {
        setError(status === 429 ? "tooMany" : "failed")
      }
    } catch {
      setError("failed")
    } finally {
      setSubmitting(false)
    }
  }

  if (sentTo) {
    return <AuthLayout title={t("sentTitle")} description={t("sentBody", { email: sentTo })} footer={toLogin} />
  }

  return (
    <AuthLayout title={t("title")} description={t("description")} footer={toLogin}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          id="sign-up-name"
          size="lg"
          label={t("name")}
          placeholder={t("namePlaceholder")}
          autoComplete="name"
          required
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          id="sign-up-email"
          type="email"
          size="lg"
          label={t("email")}
          placeholder={t("emailPlaceholder")}
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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

export default SignUpPage
