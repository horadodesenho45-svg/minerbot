import { NextResponse } from 'next/server'
import { aiErrorPayload } from '@/lib/ai/errors'
import { generateText } from '@/lib/ai/provider'
import { readJsonBody } from '@/lib/security/studio-guard'
import { STUDIO_LIMITS, clientKey, guardFailureResponse, guardStudioRequest, takeLimits } from '@/lib/security/studio-limits'
import {
  SCRIPT_RESPONSE_SCHEMA,
  SCRIPT_SYSTEM_PROMPT,
  buildCorrectionPrompt,
  buildScriptPrompt,
  draftToScript,
  parseScriptOutput,
  parseScriptRequest,
} from '@/lib/studio/ai-script'
import { validateScriptDraft, type ScriptDraft, type ValidationIssue } from '@/lib/studio/script-claims'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_BODY_BYTES = 20_000
const MAX_OUTPUT_TOKENS = 1500
const DEADLINE_MS = 50_000
const MIN_ATTEMPT_MS = 8_000

export async function POST(request: Request) {
  const access = guardStudioRequest(request)
  if (!access.ok) return guardFailureResponse(access)

  const body = await readJsonBody(request, MAX_BODY_BYTES)
  if (!body.ok) return guardFailureResponse(body)

  const parsed = parseScriptRequest(body.value)
  if (!parsed.ok) return NextResponse.json({ error: { httpStatus: 0, code: 'INVALID_REQUEST', message: parsed.message } }, { status: 400 })

  const key = clientKey(request.headers)
  const limited = takeLimits([
    { limiter: STUDIO_LIMITS.scriptPerMinute, key },
    { limiter: STUDIO_LIMITS.scriptPerDay, key },
    { limiter: STUDIO_LIMITS.scriptGlobalPerDay, key: 'global' },
  ])
  if (limited) return limited
  if (!STUDIO_LIMITS.dailyTokens.hasRoom(MAX_OUTPUT_TOKENS * 2)) {
    return guardFailureResponse({ ok: false, status: 429, code: 'DAILY_BUDGET_EXCEEDED', message: 'Cota diária de geração esgotada neste servidor.' })
  }

  const started = Date.now()
  const product = parsed.value.product
  let draft: ScriptDraft | null = null
  let issues: ValidationIssue[] = []
  let lastMeta: { provider: 'gemini' | 'groq'; label: string; model: string; finishReason: string | null } | null = null
  const usage = { promptTokens: 0, outputTokens: 0, totalTokens: 0 }

  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = DEADLINE_MS - (Date.now() - started)
      if (attempt > 0 && remaining < MIN_ATTEMPT_MS) break
      const prompt =
        attempt === 0 || !draft
          ? buildScriptPrompt(parsed.value, parsed.variant)
          : buildCorrectionPrompt(parsed.value, parsed.variant, draft, issues)
      const result = await generateText({
        system: SCRIPT_SYSTEM_PROMPT,
        prompt,
        responseSchema: SCRIPT_RESPONSE_SCHEMA,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        temperature: attempt === 0 ? 0.7 : 0.4,
        timeoutMs: Math.min(25_000, remaining),
      })
      STUDIO_LIMITS.dailyTokens.record(result.usage.totalTokens, MAX_OUTPUT_TOKENS)
      usage.promptTokens += result.usage.promptTokens ?? 0
      usage.outputTokens += result.usage.outputTokens ?? 0
      usage.totalTokens += result.usage.totalTokens ?? 0
      lastMeta = { provider: result.provider, label: result.label, model: result.model, finishReason: result.finishReason }

      const next = parseScriptOutput(result.text)
      if (next) {
        draft = next
        issues = validateScriptDraft(next, product)
        if (issues.length === 0) {
          return NextResponse.json({
            script: draftToScript(next, result.provider, result.model, parsed.variant),
            provider: result.provider,
            providerLabel: result.label,
            model: result.model,
            attempts: attempt + 1,
            claims: next.claims,
            usage,
          })
        }
      }
    }
  } catch (error) {
    const payload = aiErrorPayload(error)
    const status = payload.code === 'NOT_CONFIGURED' || payload.code === 'INVALID_PROVIDER' ? 503 : payload.httpStatus === 429 ? 429 : 502
    return NextResponse.json({ error: payload }, { status })
  }

  if (!lastMeta) {
    return NextResponse.json({ error: { httpStatus: 0, code: 'TIMEOUT', message: 'Tempo esgotado antes de gerar o roteiro.' } }, { status: 504 })
  }
  if (!draft) {
    return NextResponse.json(
      { error: { httpStatus: 200, code: 'INVALID_OUTPUT', message: `${lastMeta.label} devolveu um roteiro incompleto (finishReason: ${lastMeta.finishReason ?? 'desconhecido'}).` } },
      { status: 502 },
    )
  }
  return NextResponse.json(
    {
      error: {
        httpStatus: 200,
        code: 'VALIDATION_FAILED',
        message: `O roteiro da ${lastMeta.label} trouxe afirmações sem respaldo nos dados do produto, mesmo após uma correção. Revise os trechos abaixo ou edite manualmente.`,
        issues: issues.slice(0, 12),
      },
      draft: draftToScript(draft, lastMeta.provider, lastMeta.model, parsed.variant),
      provider: lastMeta.provider,
      model: lastMeta.model,
      usage,
    },
    { status: 422 },
  )
}
