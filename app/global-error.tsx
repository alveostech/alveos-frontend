"use client"

import { useEffect } from "react"

type GlobalErrorProps = {
  error: Error & { digest?: string }
  retry: () => void
}

const BUTTON_STYLE = {
  height: 36,
  padding: "0 14px",
  borderRadius: 8,
  border: "1px solid #18181b",
  background: "#18181b",
  color: "#ffffff",
  font: "inherit",
  fontWeight: 500,
  cursor: "pointer",
}

/**
 * The root layout itself broke. This replaces it, so nothing of the app reaches here: no stylesheet, no theme,
 * no translations. Hence the inline styles and the English text, the one language everyone gets.
 */
const GlobalError = ({ error, retry }: GlobalErrorProps) => {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: 24,
          textAlign: "center",
          background: "#f6f4ee",
          color: "#18181b",
          fontFamily: "system-ui, sans-serif",
          fontSize: 14,
        }}
      >
        <title>alveos.ai</title>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500 }}>Something went wrong</h1>
        <p style={{ margin: 0, maxWidth: 420, color: "#52525b" }}>The page couldn&apos;t be loaded. Try again in a moment.</p>
        <button type="button" onClick={() => retry()} style={BUTTON_STYLE}>
          Try again
        </button>
      </body>
    </html>
  )
}

export default GlobalError
