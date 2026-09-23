"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Input } from "@/app/_components/input/Input"
import { Button } from "@/app/_components/button/Button"

export default function LoginPage() {
  const t = useTranslations("login")
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const { status, data } = await client.auth.login({ email, password })

    if (status !== 200) {
      setSubmitting(false)
      const message = (data as { message?: string }).message
      setError(message ?? t("failed"))
      return
    }

    const next = new URLSearchParams(window.location.search).get("next")
    router.push(next && next.startsWith("/") ? next : "/")
    router.refresh()
  }

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-sm flex-col gap-8 py-32 px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          {t("title")}
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            id="email"
            label={t("email")}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            id="password"
            label={t("password")}
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          )}

          <Button type="submit" loading={submitting}>
            {submitting ? t("submitting") : t("submit")}
          </Button>
        </form>
      </main>
    </div>
  )
}
