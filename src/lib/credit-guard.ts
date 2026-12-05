/**
 * Credit guard helpers for API routes.
 * Pre-check before an operation + post-consume after success.
 */

import { NextResponse } from "next/server"
import {
  ensureCreditsAvailable,
  consumeCredits,
  CREDIT_COSTS,
  type CreditAction,
} from "@/services/credits-service"
import {
  tregDisplayCredits,
  tregMultiplier,
  type TregChargeKind,
} from "@/lib/treg-pricing"

/**
 * Pre-check: ensure user has credits before running a search/enrichment.
 * Returns a NextResponse error if blocked, or null if OK to proceed.
 */
export async function guardCredits(
  userId: string,
  email?: string | null
): Promise<NextResponse | null> {
  const check = await ensureCreditsAvailable(userId, email)
  if (!check.ok) {
    return NextResponse.json(
      {
        error: check.message || "Insufficient credits",
        code: "INSUFFICIENT_CREDITS",
        purchaseUrl:
          process.env.SCALECREDITS_URL || "https://credits.scaleplus.gg",
      },
      { status: check.status || 402 }
    )
  }
  return null // OK to proceed
}

/**
 * Post-operation: consume credits after a successful action. Callers await the
 * returned promise so serverless runtimes do not terminate before billing is
 * recorded. Billing failures are logged by the credit service and do not undo
 * the completed user operation.
 */
export async function deductCredits(
  userId: string,
  action: CreditAction,
  resultCount: number,
  meta?: {
    listId?: string
    leadId?: string
    searchId?: string
    jobRunId?: string
    searchType?: string
  },
  email?: string | null
) {
  const perUnit = CREDIT_COSTS[action]
  const total = perUnit * resultCount
  if (total <= 0) return null

  return consumeCredits(userId, {
    amount: total,
    description: `${action} × ${resultCount}`,
    metadata: {
      action,
      resultCount,
      ...meta,
    },
  }, email).catch((err) => {
    console.error("[CreditGuard] Deduction failed:", err)
    return null
  })
}

/**
 * Charge the customer for treg results we kept: what treg charged our team
 * (micro-USD) times TREG_PRICE_MULTIPLIER, as display credits. Sent as fixed
 * usage with a stable idempotency key, so a retried job never charges twice.
 */
export async function deductTregCredits(
  userId: string,
  kind: TregChargeKind,
  costMicro: number,
  meta: {
    idempotencyKey: string
    listId?: string
    leadId?: string
    searchId?: string
    jobRunId?: string
    searchType?: string
    resultCount?: number
  },
  email?: string | null
) {
  const multiplier = tregMultiplier()
  const credits = tregDisplayCredits(costMicro, multiplier)
  if (credits <= 0) return null

  return consumeCredits(userId, {
    amount: credits,
    description: `treg ${kind} (cost x ${multiplier})`,
    metadata: {
      ...meta,
      action: `treg:${kind}`,
      provider: "treg",
      tregCostMicro: Math.round(costMicro),
      tregMultiplier: multiplier,
    },
  }, email).catch((err) => {
    console.error("[CreditGuard] treg deduction failed:", err)
    return null
  })
}
