import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Page } from "@/components/ui/page"
import { Panel } from "@/components/ui/panel"
import { getSessionContext } from "@/lib/auth"
import { formatTime, credits } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Credit history" }
export const dynamic = "force-dynamic"

type LedgerRow = {
  id: string
  kind: string
  amount: number | string
  balance_after: number | string
  note: string | null
  created_at: string
}

export default async function WalletHistoryPage() {
  const session = await getSessionContext()
  if (!session.user) redirect("/login?next=/wallet/history")
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("wallet_ledger")
    .select("id, kind, amount, balance_after, note, created_at")
    .order("created_at", { ascending: false })
    .limit(50)
  const rows = (data ?? []) as LedgerRow[]

  return (
    <Page>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">Credit history</h1>
        </div>
        <Link href="/wallet" className="text-sm font-semibold text-[var(--sporty)]">
          Add credits
        </Link>
      </div>

      <Panel className="overflow-hidden">
        {error && <p className="px-5 py-4 text-sm text-[var(--rose)]">Couldn’t load your history. Try again soon.</p>}
        {!error && rows.length === 0 && <p className="px-5 py-6 text-sm text-[var(--muted)]">No credits added yet.</p>}
        {!error && rows.length > 0 && (
          <div className="divide-y divide-[var(--line)]">
            {rows.map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">{row.note ?? (row.kind === "deposit" ? "Credits added" : "Credits removed")}</p>
                  <p className="text-xs text-[var(--muted)]">{formatTime(row.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className={`font-mono text-sm font-bold ${row.kind === "deposit" ? "text-[var(--mint)]" : "text-[var(--text)]"}`}>
                    {row.kind === "deposit" ? "+" : "−"}
                    {credits(Number(row.amount))}
                  </p>
                  <p className="font-mono text-xs text-[var(--muted)]">Bal {credits(Number(row.balance_after))}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Link href="/aviator" className="text-center text-sm font-semibold text-[var(--sporty)]">
        Back to Aviator
      </Link>
    </Page>
  )
}
