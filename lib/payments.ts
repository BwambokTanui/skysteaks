import "server-only"

import { createServiceClient } from "@/lib/supabase/service"
import { ConfigError, GameDataError, isSchemaMessage } from "@/lib/game/errors"

/** Real crypto a player sent, or says they sent, before the site became play-money only. */
export type PastPayment = {
  id: string
  userId: string
  username?: string
  amountUsd: number
  crypto: number
  asset: string
  network: string
  isFee: boolean
  verified: boolean
  createdAt: string
  refundedAt: string | null
  refundReference: string | null
}

export async function listPastPayments(userId?: string): Promise<PastPayment[]> {
  const service = createServiceClient()
  if (!service) throw new ConfigError()
  let query = service
    .from("deposit_requests")
    .select("id, user_id, amount_usd, requested_crypto, asset, network, status, note, created_at, refunded_at, refund_reference")
    .or("status.in.(approved,awaiting_confirmation),user_confirmed_at.not.is.null")
    .order("created_at", { ascending: false })
  if (userId) query = query.eq("user_id", userId)
  const { data, error } = await query
  if (error) {
    // Fresh databases never had a payments table.
    if (isSchemaMessage(error.message)) return []
    throw new GameDataError(error.message)
  }
  const payments = (data ?? []).map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    amountUsd: Number(row.amount_usd),
    crypto: Number(row.requested_crypto),
    asset: String(row.asset),
    network: String(row.network),
    isFee: /^(Commission|Escrow) fee/.test(String(row.note ?? "")),
    verified: row.status === "approved",
    createdAt: String(row.created_at),
    refundedAt: row.refunded_at ? String(row.refunded_at) : null,
    refundReference: row.refund_reference ? String(row.refund_reference) : null,
  }))
  if (userId || payments.length === 0) return payments

  const ids = [...new Set(payments.map((item) => item.userId))]
  const { data: profiles, error: profileError } = await service.from("profiles").select("id, username").in("id", ids)
  if (profileError) throw new GameDataError(profileError.message)
  const names = new Map((profiles ?? []).map((row) => [String(row.id), String(row.username)]))
  return payments.map((item) => ({ ...item, username: names.get(item.userId) ?? "pilot" }))
}
