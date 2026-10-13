const DEFAULT_PATH = "/dashboard"

/**
 * Where to go after login: `next` only if it's a path on this site. `//evil.example` and
 * `/\evil.example` start with "/" too, but browsers resolve them to another site — an open
 * redirect a phishing link could abuse right after a real login.
 */
export const safeNextPath = (next: string | null) => {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return DEFAULT_PATH
  }
  // whatever slips through the checks above, resolving against this origin settles it
  const url = new URL(next, window.location.origin)
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : DEFAULT_PATH
}
