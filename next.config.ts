import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

const nextConfig: NextConfig = {
  // Default is bottom-left, where it overlaps the sidebar user menu.
  devIndicators: { position: "bottom-right" },
}

export default withNextIntl(nextConfig)
