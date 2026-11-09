import { NextRequest, NextResponse } from "next/server"

const AUTH_MARKER_COOKIE = "is_authenticated"

// "/oauth": the authorization page an MCP client (Claude, Kiro) opens needs the user signed in
const protectedRoutes = ["/dashboard", "/oauth", "/organizations"]

// Screens for signed-out people only (their API routes refuse a session too):
// a signed-in visitor goes straight to the dashboard
const signedOutRoutes = ["/", "/login", "/sign-up", "/forgot-password", "/reset-password", "/complete-account"]

const matches = (path: string, route: string) => path === route || path.startsWith(`${route}/`)

export default function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
  // only a hint (the API decides): a stale marker gets cleared by the API's next response
  const signedIn = !!req.cookies.get(AUTH_MARKER_COOKIE)

  if (!signedIn && protectedRoutes.some((route) => matches(path, route))) {
    const loginUrl = new URL("/login", req.nextUrl)
    // with the query: /oauth/authorize can't resume without its `uid`
    loginUrl.searchParams.set("next", `${path}${req.nextUrl.search}`)
    return NextResponse.redirect(loginUrl)
  }

  if (signedIn && signedOutRoutes.includes(path)) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/", "/login", "/sign-up", "/forgot-password", "/reset-password", "/complete-account", "/dashboard/:path*", "/oauth/:path*", "/organizations/:path*"],
}
