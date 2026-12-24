"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/notice"
import { Page } from "@/components/ui/page"
import { Panel } from "@/components/ui/panel"
import { money, usd } from "@/lib/format"
import type { PastPayment } from "@/lib/payments"

type Overview = {
  serverNow: string
  round: {
    id: string
    roundNumber: number
    status: string
    serverSeed: string | null
    serverSeedHash: string
    crashPoint: number | null
    bettingEndsAt: string
    flyingStartedAt: string | null
  } | null
  users: { id: string; username: string; balance: number; isAdmin: boolean; createdAt: string }[]
  tickets: { id: string; userId: string; stake: number; totalOdds: number; potentialPayout: number; status: string; createdAt: string }[]
  liveEvents: number
  history: { roundNumber: number; crashPoint: number; forced: boolean; status: string }[]
  payments: PastPayment[]
}

export function AdminDashboard({ initial }: { initial: Overview }) {
  const [data, setData] = useState(initial)
  const [message, setMessage] = useState<string | null>(null)
  const [tone, setTone] = useState<"error" | "info">("info")
  const [pending, setPending] = useState(false)

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/overview", { cache: "no-store" })
    if (!response.ok) return
    setData((await response.json()) as Overview)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), 5000)
    return () => window.clearInterval(timer)
  }, [refresh])

  async function setBalance(userId: string, balance: string) {
    setPending(true)
    setMessage(null)
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set-balance", userId, balance: Number(balance) }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || "Could not update balance")
      setTone("info")
      setMessage("Balance updated.")
      await refresh()
    } catch (caught) {
      setTone("error")
      setMessage(caught instanceof Error ? caught.message : "Could not update balance")
    } finally {
      setPending(false)
    }
  }

  async function setAdmin(userId: string, isAdmin: boolean) {
    setPending(true)
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set-admin", userId, isAdmin }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || "Could not update admin flag")
      setTone("info")
      setMessage(isAdmin ? "Admin granted." : "Admin removed.")
      await refresh()
    } catch (caught) {
      setTone("error")
      setMessage(caught instanceof Error ? caught.message : "Could not update admin flag")
    } finally {
      setPending(false)
    }
  }

  async function markRefunded(item: PastPayment) {
    const reference = window.prompt(`Transaction hash for the ${usd(item.amountUsd)} refund to ${item.username}`)
    if (!reference) return
    setPending(true)
    setMessage(null)
    try {
      const response = await fetch("/api/admin/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: item.id, reference }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || "Could not record refund")
      setTone("info")
      setMessage("Refund recorded.")
      await refresh()
    } catch (caught) {
      setTone("error")
      setMessage(caught instanceof Error ? caught.message : "Could not record refund")
    } finally {
      setPending(false)
    }
  }

  const round = data.round
  const owed = data.payments.filter((item) => !item.refundedAt)
  return (
    <Page width="lg">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[var(--sporty)]">ADMIN</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">Control center</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Players, rounds, tickets and refunds.</p>
      </div>

      {message && <Notice tone={tone}>{message}</Notice>}

      <Panel className="grid gap-3 p-5">
        <div>
          <h2 className="text-lg font-bold">Refunds owed · {usd(owed.reduce((sum, item) => sum + item.amountUsd, 0))}</h2>
          <p className="text-sm text-[var(--muted)]">
            Crypto players paid before the site became play-money only. Check each one on-chain, send it back, then record the transaction hash.
          </p>
        </div>
        {data.payments.length === 0 && <p className="text-sm text-[var(--muted)]">No past payments on record.</p>}
        {data.payments.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-elevated)] p-3 text-sm">
            <div className="min-w-0">
              <p className="font-semibold">
                {item.username} · {usd(item.amountUsd)}
                {item.isFee ? " · withdrawal fee" : ""}
              </p>
              <p className="font-mono text-xs text-[var(--muted)]">
                {item.crypto} {item.asset} · {item.network} · {item.verified ? "receipt approved" : "receipt not checked"}
              </p>
              {item.refundReference && <p className="break-all font-mono text-xs text-[var(--muted)]">Refund: {item.refundReference}</p>}
            </div>
            {item.refundedAt ? (
              <span className="text-xs font-semibold text-[var(--mint)]">Refunded</span>
            ) : (
              <Button type="button" size="sm" disabled={pending} onClick={() => void markRefunded(item)}>
                Record refund
              </Button>
            )}
          </div>
        ))}
      </Panel>

      <Panel className="grid gap-3 p-5">
        <div>
          <h2 className="text-lg font-bold">Aviator · round {round?.roundNumber ?? "—"}</h2>
          <p className="text-sm text-[var(--muted)]">
            <span className="capitalize">{round?.status ?? "offline"}</span>. Crash points come from the seed and stay hidden until each round ends.
          </p>
        </div>
        <p className="break-all font-mono text-xs text-[var(--muted)]">Hash: {round?.serverSeedHash ?? "—"}</p>
        <div className="flex flex-wrap gap-2">
          {data.history.map((item) => (
            <span key={item.roundNumber} title={`Round ${item.roundNumber}`} className="rounded-full bg-[var(--bg-elevated)] px-3 py-1 font-mono text-xs font-bold">
              {item.crashPoint.toFixed(2)}x{item.forced ? " · forced" : ""}
            </span>
          ))}
        </div>
      </Panel>

      <Panel className="grid gap-3 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Players</h2>
            <p className="text-sm text-[var(--muted)]">Live sports events: {data.liveEvents}</p>
          </div>
        </div>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-[var(--muted)]">
              <tr>
                <th className="px-2 py-2 font-medium">User</th>
                <th className="px-2 py-2 font-medium">Balance</th>
                <th className="px-2 py-2 font-medium">Role</th>
                <th className="px-2 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((user) => (
                <tr key={user.id} className="border-t border-[var(--line)]">
                  <td className="px-2 py-3 font-semibold">{user.username}</td>
                  <td className="px-2 py-3 font-mono">{money(user.balance)}</td>
                  <td className="px-2 py-3">{user.isAdmin ? "Admin" : "Player"}</td>
                  <td className="px-2 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold"
                        disabled={pending}
                        onClick={() => {
                          const value = window.prompt(`New balance for ${user.username}`, String(user.balance))
                          if (value != null) void setBalance(user.id, value)
                        }}
                      >
                        Set balance
                      </button>
                      <button
                        type="button"
                        className="rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold"
                        disabled={pending}
                        onClick={() => void setAdmin(user.id, !user.isAdmin)}
                      >
                        {user.isAdmin ? "Revoke admin" : "Make admin"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="grid gap-3 p-5">
        <h2 className="text-lg font-bold">Recent sports tickets</h2>
        {data.tickets.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No tickets yet.</p>
        ) : (
          <div className="grid gap-2">
            {data.tickets.map((ticket) => (
              <div key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                <span className="font-mono text-xs text-[var(--muted)]">{ticket.id.slice(0, 8)}</span>
                <span>
                  {money(ticket.stake)} @ {ticket.totalOdds.toFixed(2)}
                </span>
                <span className="capitalize">{ticket.status}</span>
                <span className="font-mono">{money(ticket.potentialPayout)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </Page>
  )
}
