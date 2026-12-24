import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { WalletPanel } from "@/components/wallet/wallet-panel"
import { getSessionContext } from "@/lib/auth"
import { listPastPayments } from "@/lib/payments"

export const metadata: Metadata = { title: "Play credits" }
export const dynamic = "force-dynamic"

export default async function WalletPage() {
  const session = await getSessionContext()
  if (!session.user) redirect("/login?next=/wallet")
  return <WalletPanel payments={await listPastPayments(session.user.id)} />
}
