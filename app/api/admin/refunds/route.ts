import { NextResponse } from "next/server"
import { AdminForbiddenError, requireAdmin } from "@/lib/admin"
import { fail, fromError, GameDataError } from "@/lib/game/errors"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/** Records that a past crypto payment has been sent back. Moves no money. */
export async function POST(request: Request) {
  try {
    const { service } = await requireAdmin()
    const body = (await request.json()) as { paymentId?: string; reference?: string }
    const reference = String(body.reference ?? "").trim()
    if (!body.paymentId) return fail("Payment id required.", 400)
    if (reference.length < 8 || reference.length > 200) return fail("Enter the refund transaction hash.", 400)
    const { data, error } = await service
      .from("deposit_requests")
      .update({ refunded_at: new Date().toISOString(), refund_reference: reference })
      .eq("id", body.paymentId)
      .is("refunded_at", null)
      .select("id")
      .maybeSingle()
    if (error) throw new GameDataError(error.message)
    if (!data) return fail("Payment not found or already refunded.", 404)
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof AdminForbiddenError) return fail(error.message, 403)
    return fromError(error)
  }
}
