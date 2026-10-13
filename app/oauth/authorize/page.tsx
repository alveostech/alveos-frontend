"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { OauthInteractionSchema } from "@/sdk/api"
import { AuthLayout } from "@/app/_components/auth-layout/AuthLayout"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"

type OauthScope = OauthInteractionSchema["scopes"][number]

type AuthorizeState =
  | { kind: "loading" }
  | { kind: "consent", uid: string, clientName: string, scopes: OauthScope[] }
  | { kind: "redirecting" }
  // expired or unknown request (404), or opened by another account (403)
  | { kind: "invalid" | "otherAccount" | "error" }

// The API answers with where the browser goes next: back to the OIDC provider, then to the client
const leaveTo = (redirectTo: string) => window.location.assign(redirectTo)

/**
 * Where an MCP client (Claude, Kiro) sends the user to connect to Alveos: the sign-in is the app
 * session (the proxy sends signed-out users to /login first), then the user picks the scopes to grant.
 */
const OauthAuthorizePage = () => {
  const t = useTranslations("oauthAuthorize")
  const router = useRouter()
  const [state, setState] = useState<AuthorizeState>({ kind: "loading" })
  const [selected, setSelected] = useState<OauthScope[]>([])
  const [submitting, setSubmitting] = useState<"allow" | "deny" | null>(null)
  const [submitError, setSubmitError] = useState(false)

  useEffect(() => {
    const uid = new URLSearchParams(window.location.search).get("uid") ?? ""
    let cancelled = false

    const load = async() => {
      const { status, data } = await client.oauth.getOauthInteractionDetails({ uid })
      if (cancelled) {
        return
      }
      if (status === 401) {
        // the session ended after the proxy let the page through
        router.replace(`/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`)
        return
      }
      if (status !== 200) {
        setState({ kind: status === 403 ? "otherAccount" : status === 404 || status === 400 ? "invalid" : "error" })
        return
      }

      if (data.prompt === "login") {
        // nothing to ask: being signed in to the app is the login
        setState({ kind: "redirecting" })
        const login = await client.oauth.loginOauthInteraction({ uid })
        if (!cancelled) {
          if (login.status === 200) {
            leaveTo(login.data.redirectTo)
          } else {
            setState({ kind: login.status === 404 ? "invalid" : "error" })
          }
        }
        return
      }

      setState({ kind: "consent", uid, clientName: data.client.name, scopes: data.scopes })
      setSelected(data.scopes)
    }

    load().catch(() => {
      if (!cancelled) {
        setState({ kind: "error" })
      }
    })

    return () => {
      cancelled = true
    }
  }, [router])

  if (state.kind === "loading" || state.kind === "redirecting") {
    return <AuthLayout title={t(state.kind === "loading" ? "loadingTitle" : "redirectingTitle")} />
  }

  if (state.kind !== "consent") {
    return <AuthLayout title={t(`${state.kind}.title`)} description={t(`${state.kind}.body`)} />
  }

  const { uid, clientName, scopes } = state

  const toggle = (scope: OauthScope, checked: boolean) => {
    setSelected((current) => (checked ? [...current, scope] : current.filter((item) => item !== scope)))
  }

  const submit = async(decision: "allow" | "deny") => {
    setSubmitting(decision)
    setSubmitError(false)
    try {
      const { status, data } = decision === "allow"
        ? await client.oauth.consentOauthInteraction({ uid, scopes: selected })
        : await client.oauth.abortOauthInteraction({ uid })
      if (status === 200) {
        // stays "submitting" while the browser leaves
        leaveTo(data.redirectTo)
        return
      }
      if (status === 404) {
        setState({ kind: "invalid" })
        return
      }
    } catch {
      // handled below, like any other failure
    }
    setSubmitError(true)
    setSubmitting(null)
  }

  return (
    <AuthLayout title={t("title", { client: clientName })} description={t("description", { client: clientName })}>
      <div className="flex flex-col gap-6">
        {scopes.length > 0 && (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-sm font-medium">{t("scopesLabel")}</legend>
            {scopes.map((scope) => (
              <Checkbox
                key={scope}
                id={`oauth-scope-${scope}`}
                label={t(`scopes.${scope}`)}
                checked={selected.includes(scope)}
                onChange={(event) => toggle(scope, event.target.checked)}
                disabled={!!submitting}
              />
            ))}
          </fieldset>
        )}
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("alwaysGranted")}</p>
        {submitError && <p className="text-sm text-red-600 dark:text-red-400">{t("submitError")}</p>}
        <div className="flex gap-3">
          <Button size="lg" className="flex-1" loading={submitting === "allow"} disabled={!!submitting} onClick={() => void submit("allow")}>
            {t("allow")}
          </Button>
          <Button size="lg" variant="secondary" className="flex-1" loading={submitting === "deny"} disabled={!!submitting} onClick={() => void submit("deny")}>
            {t("deny")}
          </Button>
        </div>
      </div>
    </AuthLayout>
  )
}

export default OauthAuthorizePage
