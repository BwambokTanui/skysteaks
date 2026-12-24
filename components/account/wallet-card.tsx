"use client"

import Link from "next/link"
import { useBalance } from "@/components/layout/balance"
import { buttonClasses } from "@/components/ui/button"
import { Panel } from "@/components/ui/panel"
import { money } from "@/lib/format"

export function WalletCard() {
  const { balance } = useBalance()
  return (
    <Panel padded className="grid gap-4">
      <div>
        <p className="text-sm text-[var(--muted)]">Play credits</p>
        <p className="mt-1 break-words font-mono text-4xl font-bold">{balance == null ? "—" : money(balance)}</p>
        <p className="mt-2 text-sm text-[var(--muted)]">Free to play. Credits have no cash value.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/wallet" className={buttonClasses("primary", "md")}>
          Add free credits
        </Link>
        <Link href="/wallet/history" className={buttonClasses("ghost", "md")}>
          History
        </Link>
      </div>
    </Panel>
  )
}
