import { NextResponse } from "next/server"
import { getUserId } from "@/lib/auth"
import { fail, fromError, GameDataError } from "@/lib/game/errors"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const userId = await getUserId()
    if (!userId) return fail("Sign in to add credits.", 401)
    const body = (await request.json().catch(() => ({}))) as { amount?: number }
    const amount = Number(body.amount ?? 1000)
    if (!Number.isFinite(amount) || amount < 10 || amount > 10000) {
      return fail("Choose between 10 and 10,000 credits.", 400)
    }
    const supabase = await createClient()
    const { data, error } = await supabase.rpc("deposit_play_credit", { p_amount: amount })
    if (error) throw new GameDataError(error.message)
    return NextResponse.json({ balance: Number(data) })
  } catch (error) {
    return fromError(error)
  }
}
