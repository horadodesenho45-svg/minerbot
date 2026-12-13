import 'server-only'
import { NextResponse } from 'next/server'
import { FixedWindowLimiter, TokenBudget, checkStudioAccess, clientKey, type GuardFailure } from './studio-guard'

/** Per-instance, in-memory caps (see studio-guard.ts for the persistence caveat). */
export const STUDIO_LIMITS = {
  scriptPerMinute: new FixedWindowLimiter(4, 60_000),
  scriptPerDay: new FixedWindowLimiter(40, 86_400_000),
  scriptGlobalPerDay: new FixedWindowLimiter(200, 86_400_000),
  statusPerMinute: new FixedWindowLimiter(6, 60_000),
  dailyTokens: new TokenBudget(400_000),
}

export function guardFailureResponse(failure: GuardFailure, retryAfterSeconds?: number) {
  return NextResponse.json(
    { error: { httpStatus: 0, code: failure.code, message: failure.message } },
    { status: failure.status, headers: retryAfterSeconds ? { 'retry-after': String(retryAfterSeconds) } : undefined },
  )
}

export function guardStudioRequest(request: Request) {
  return checkStudioAccess({
    method: request.method,
    headers: request.headers,
    vercelEnv: process.env.VERCEL_ENV,
    allowProduction: process.env.STUDIO_AI_ALLOW_PRODUCTION === 'true',
  })
}

export function takeLimits(limiters: { limiter: FixedWindowLimiter; key: string }[]) {
  for (const { limiter, key } of limiters) {
    const result = limiter.take(key)
    if (!result.ok) {
      return guardFailureResponse(
        { ok: false, status: 429, code: 'RATE_LIMITED', message: `Limite de uso atingido. Tente de novo em ${result.retryAfterSeconds}s.` },
        result.retryAfterSeconds,
      )
    }
  }
  return null
}

export { clientKey }
