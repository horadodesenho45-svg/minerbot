import { NextResponse } from 'next/server'
import { aiErrorPayload } from '@/lib/ai/errors'
import { generateText, getProviderStatus } from '@/lib/ai/provider'
import { STUDIO_LIMITS, clientKey, guardFailureResponse, guardStudioRequest, takeLimits } from '@/lib/security/studio-limits'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * Diagnostic ping for the configured AI provider. Disabled in production;
 * returns only status codes and messages, never credentials.
 */
export async function GET(request: Request) {
  const access = guardStudioRequest(request)
  if (!access.ok) return guardFailureResponse(access)

  const status = getProviderStatus()
  const base = { environment: process.env.VERCEL_ENV ?? 'local', ...status }
  if (!status.provider) {
    return NextResponse.json(
      { ...base, ok: false, error: { httpStatus: 0, code: 'INVALID_PROVIDER', message: 'AI_PROVIDER tem um valor não suportado. Use "groq" ou "gemini".' } },
      { status: 503 },
    )
  }
  if (!status.configured) {
    return NextResponse.json(
      { ...base, ok: false, error: { httpStatus: 0, code: 'NOT_CONFIGURED', message: `Variáveis do provedor ${status.label} ausentes neste ambiente.` } },
      { status: 503 },
    )
  }

  const limited = takeLimits([{ limiter: STUDIO_LIMITS.statusPerMinute, key: clientKey(request.headers) }])
  if (limited) return limited
  if (!STUDIO_LIMITS.dailyTokens.hasRoom(320)) {
    return guardFailureResponse({ ok: false, status: 429, code: 'DAILY_BUDGET_EXCEEDED', message: 'Cota diária de geração esgotada neste servidor.' })
  }

  const started = Date.now()
  try {
    const result = await generateText({
      prompt: 'Responda somente com a palavra: ok',
      // Reasoning models (e.g. gpt-oss) spend tokens thinking before answering.
      maxOutputTokens: 256,
      temperature: 0,
      timeoutMs: 15_000,
    })
    STUDIO_LIMITS.dailyTokens.record(result.usage.totalTokens, 320)
    return NextResponse.json({
      ...base,
      ok: result.text.length > 0,
      latencyMs: Date.now() - started,
      reply: result.text.slice(0, 40),
      finishReason: result.finishReason,
      usage: result.usage,
    })
  } catch (error) {
    return NextResponse.json({ ...base, ok: false, latencyMs: Date.now() - started, error: aiErrorPayload(error) }, { status: 502 })
  }
}
