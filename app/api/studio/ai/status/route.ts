import { NextResponse } from 'next/server'
import { generateContent, geminiErrorPayload, getGeminiConfig } from '@/lib/ai/gemini'

export const dynamic = 'force-dynamic'

/**
 * Diagnostic ping for the Gemini integration. Disabled in production;
 * returns only status codes and messages, never credentials.
 */
export async function GET() {
  if (process.env.VERCEL_ENV === 'production') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const config = getGeminiConfig()
  const base = {
    environment: process.env.VERCEL_ENV ?? 'local',
    configured: Boolean(config),
    model: config?.model ?? null,
  }
  if (!config) {
    return NextResponse.json(
      { ...base, ok: false, error: { httpStatus: 0, code: 'NOT_CONFIGURED', message: 'Variáveis do Gemini ausentes neste ambiente.' } },
      { status: 503 },
    )
  }

  const started = Date.now()
  try {
    const result = await generateContent({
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
    return NextResponse.json({ ...base, ok: false, latencyMs: Date.now() - started, error: geminiErrorPayload(error) }, { status: 502 })
  }
}
