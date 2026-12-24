"use client"

import { useEffect, useMemo, useState } from "react"
import { getMultiplier, subscribeMultiplier } from "@/lib/game/ticker"
import { money } from "@/lib/format"
import type { LiveBet, PublicRound } from "@/lib/game/types"

type FloatItem = {
  id: string
  username: string
  multiplier: number
  payout: number
  lane: number
}

/** How long a cashout stays visible, measured in multiplier. */
const FLOAT_WINDOW = 0.33

/** Real players only: counts and cashouts come straight from this round's bets. */
export function useCashoutCrowd({ round, liveBets }: { round: PublicRound | null; liveBets: LiveBet[] }) {
  const [multiplier, setMultiplier] = useState(1)

  useEffect(() => {
    const sync = () => setMultiplier(getMultiplier())
    sync()
    const unsubscribe = subscribeMultiplier(sync)
    return () => {
      unsubscribe()
    }
  }, [round?.id, round?.status])

  return useMemo(() => {
    const floats: FloatItem[] =
      round?.status === "betting"
        ? []
        : liveBets
            .filter((bet) => bet.status === "cashed" && bet.cashoutMultiplier != null && multiplier - bet.cashoutMultiplier <= FLOAT_WINDOW)
            .slice(0, 5)
            .map((bet, index) => ({
              id: bet.id,
              username: bet.mine ? "You" : bet.username,
              multiplier: bet.cashoutMultiplier ?? 1,
              payout: bet.amount + (bet.profit ?? 0),
              lane: index,
            }))
    return { floats, inPlay: liveBets.filter((bet) => bet.status === "open").length, total: liveBets.length }
  }, [round?.status, liveBets, multiplier])
}

export function CashoutFloats({ items }: { items: FloatItem[] }) {
  if (!items.length) return null
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {items.map((item) => (
        <div
          key={item.id}
          className="cashout-float absolute left-3 flex max-w-[min(220px,62%)] items-center gap-2 rounded-full border border-[#39ff14]/40 bg-[#07140c]/88 px-2.5 py-1 text-[11px] shadow-[0_0_16px_rgba(57,255,20,0.22)] backdrop-blur-sm"
          style={{ top: `${28 + item.lane * 13}%` }}
        >
          <span className="max-w-[68px] truncate text-white/90">{item.username}</span>
          <span className="font-mono font-semibold text-[#39ff14]">{item.multiplier.toFixed(2)}x</span>
          <span className="font-mono text-[#9dffb0]">+{money(item.payout)}</span>
        </div>
      ))}
    </div>
  )
}
