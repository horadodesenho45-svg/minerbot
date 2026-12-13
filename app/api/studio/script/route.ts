import { NextResponse } from 'next/server'
import { aiErrorPayload } from '@/lib/ai/errors'
import { generateText } from '@/lib/ai/provider'
import { SCRIPT_RESPONSE_SCHEMA, SCRIPT_SYSTEM_PROMPT, buildScriptPrompt, parseScriptRequest, sanitizeScript } from '@/lib/studio/ai-script'

export const dynamic = 'force-dynamic'

const MAX_BODY_BYTES = 20_000

export async function POST(request: Request) {
  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Dados do produto grandes demais.' } }, { status: 413 })
  }

  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'JSON inválido.' } }, { status: 400 })
  }

  const parsed = parseScriptRequest(body)
  if (!parsed.ok) return NextResponse.json({ error: { code: 'INVALID_REQUEST', message: parsed.message } }, { status: 400 })

  const variantInput = (body as { variant?: unknown }).variant
  const variant = Number.isInteger(variantInput) && (variantInput as number) >= 0 && (variantInput as number) < 50 ? (variantInput as number) : 0

  try {
    const result = await generateText({
      system: SCRIPT_SYSTEM_PROMPT,
      prompt: buildScriptPrompt(parsed.value, variant),
      responseSchema: SCRIPT_RESPONSE_SCHEMA,
      maxOutputTokens: 4096,
      temperature: 0.8,
    })
    const script = sanitizeScript(result.text, parsed.value, variant)
    if (!script) {
      return NextResponse.json(
        { error: { httpStatus: 200, code: 'INVALID_OUTPUT', message: `${result.label} devolveu um roteiro incompleto (finishReason: ${result.finishReason ?? 'desconhecido'}).` } },
        { status: 502 },
      )
    }
    return NextResponse.json({ script, provider: result.provider, providerLabel: result.label, model: result.model, usage: result.usage })
  } catch (error) {
    const payload = aiErrorPayload(error)
    const status = payload.code === 'NOT_CONFIGURED' ? 503 : payload.httpStatus === 429 ? 429 : 502
    return NextResponse.json({ error: payload }, { status })
  }
}
