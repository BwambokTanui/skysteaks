import type { Metadata, Viewport } from "next"
import { JetBrains_Mono, Outfit } from "next/font/google"
import { Providers } from "@/components/layout/providers"
import { getSessionContext } from "@/lib/auth"
import "./globals.css"

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" })
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" })

export const metadata: Metadata = {
  title: { default: "SkySteaks", template: "%s · SkySteaks" },
  description: "Free play-money sports picks and Aviator crash rounds. No deposits, no withdrawals, no cash value.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#e31b23",
}

export const dynamic = "force-dynamic"

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionContext()
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${mono.variable} flex min-h-dvh flex-col bg-[var(--bg)] font-sans text-[var(--text)] antialiased`}>
        <Providers
          configured={session.configured}
          email={session.user?.email ?? null}
          username={session.profile?.username ?? null}
          balance={session.profile?.balance ?? null}
          isAdmin={session.profile?.isAdmin ?? false}
        >
          {children}
        </Providers>
      </body>
    </html>
  )
}
