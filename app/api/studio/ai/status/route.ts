import { NextResponse } from 'next/server'
import { aiErrorPayload } from '@/lib/ai/errors'
import { generateText, getProviderStatus } from '@/lib/ai/provider'

export const dynamic = 'force-dynamic'

/**
 * Diagnostic ping for the configured AI provider. Disabled in production;
 * returns only status codes and messages, never credentials.
 */
export async function GET() {
  if (process.env.VERCEL_ENV === 'production') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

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

  const started = Date.now()
  try {
    const result = await generateText({
      prompt: 'Responda somente com a palavra: ok',
      maxOutputTokens: 512,
      temperature: 0,
      timeoutMs: 20_000,
    })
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
