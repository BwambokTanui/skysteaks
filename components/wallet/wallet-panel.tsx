"use client"

import Link from "next/link"
import { useState } from "react"
import { useBalance } from "@/components/layout/balance"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/notice"
import { Page } from "@/components/ui/page"
import { Panel } from "@/components/ui/panel"
import { cn } from "@/lib/cn"
import { credits, formatTime, money, usd } from "@/lib/format"
import type { PastPayment } from "@/lib/payments"

const AMOUNTS = [500, 1000, 5000, 10000]

export function WalletPanel({ payments }: { payments: PastPayment[] }) {
  const { balance, setBalance } = useBalance()
  const [amount, setAmount] = useState(1000)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<{ tone: "error" | "info"; text: string } | null>(null)

  async function addCredits() {
    setPending(true)
    setResult(null)
    try {
      const response = await fetch("/api/account/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || "Could not add credits.")
      setBalance(Number(data.balance))
      setResult({ tone: "info", text: `${credits(amount)} added.` })
    } catch (caught) {
      setResult({ tone: "error", text: caught instanceof Error ? caught.message : "Could not add credits." })
    } finally {
      setPending(false)
    }
  }

  return (
    <Page>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Play credits</h1>
        <Link href="/wallet/history" className="text-sm font-semibold text-[var(--sporty)]">
          History
        </Link>
      </div>

      <section className="rounded-[24px] bg-[linear-gradient(135deg,#e31b23,#a80f16)] p-6 text-white shadow-[var(--shadow-lg)]">
        <p className="text-sm text-white/80">Your balance</p>
        <p className="mt-1 break-words font-mono text-4xl font-bold">{balance == null ? "—" : money(balance)}</p>
        <p className="mt-3 text-sm text-white/85">Free credits for fun. They have no cash value and can’t be bought or withdrawn.</p>
      </section>

      <Panel padded className="grid gap-4">
        <h2 className="text-lg font-bold">Add free credits</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AMOUNTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={amount === value}
              onClick={() => setAmount(value)}
              className={cn(
                "h-12 rounded-2xl border font-mono text-sm font-bold transition",
                amount === value
                  ? "border-[var(--sporty)] bg-[#ffe8ea] text-[var(--sporty-deep)]"
                  : "border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--text)] hover:bg-[#e7ebf2]",
              )}
            >
              {value.toLocaleString("en-US")}
            </button>
          ))}
        </div>
        <Button type="button" size="lg" disabled={pending} onClick={() => void addCredits()}>
          {pending ? "Adding…" : `Add ${amount.toLocaleString("en-US")} credits`}
        </Button>
        <div aria-live="polite">{result && <Notice tone={result.tone}>{result.text}</Notice>}</div>
        <p className="text-xs text-[var(--muted)]">Balances are capped at 50,000 credits when adding more.</p>
      </Panel>

      {payments.length > 0 && (
        <Panel padded className="grid gap-3">
          <div>
            <h2 className="text-lg font-bold">Your past crypto payments</h2>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
              SkySteaks no longer takes payments. These are on record for refund. Never send more money to receive one.
            </p>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {payments.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {item.crypto} {item.asset}
                    {item.isFee ? " · withdrawal fee" : ""}
                  </p>
                  <p className="text-xs text-[var(--muted)]">{formatTime(item.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold">{usd(item.amountUsd)}</p>
                  <p className="text-xs text-[var(--muted)]">{item.refundedAt ? "Refunded" : "Not yet refunded"}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </Page>
  )
}
