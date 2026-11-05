import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { NextIntlClientProvider } from "next-intl"
import { getLocale } from "next-intl/server"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { ScrollLine } from "./_components/scroll-line/ScrollLine"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

// The brand name, not translated
export const metadata: Metadata = {
  title: "alveos.ai",
}

const SIDEBAR_COLLAPSED_SCRIPT = `
  try {
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
      document.documentElement.setAttribute('data-sidebar-collapsed', 'true')
    }
  } catch {}
`

const RootLayout = async ({ children }: LayoutProps<"/">) => {
  const locale = await getLocale()

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_COLLAPSED_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>
          <NuqsAdapter>{children}</NuqsAdapter>
        </NextIntlClientProvider>
        <ScrollLine />
      </body>
    </html>
  )
}

export default RootLayout
