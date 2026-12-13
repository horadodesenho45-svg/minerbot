import 'server-only'
import { AiError, scrubSecrets } from './errors'
import type { GenerateOptions, GenerateResult } from './gemini'

/**
 * Minimal server-side client for Groq's OpenAI-compatible chat API.
 * Plain chat completion only: no tools, web search or other add-ons.
 */

const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL_PATTERN = /^[a-z0-9][a-z0-9.\-_/:]{1,99}$/i
const REASONING_MODEL_PATTERN = /(^|\/)gpt-oss-/i

export function getGroqConfig() {
  const apiKey = process.env.GROQ_API_KEY?.trim()
  const model = process.env.GROQ_MODEL?.trim()
  if (!apiKey || !model) return null
  return { apiKey, model }
}

interface GroqResponse {
  choices?: { message?: { content?: string | null }; finish_reason?: string }[]
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
  error?: { message?: string; type?: string; code?: string }
}

export async function generateWithGroq(options: GenerateOptions): Promise<GenerateResult> {
  const config = getGroqConfig()
  if (!config) throw new AiError(0, 'NOT_CONFIGURED', 'GROQ_API_KEY ou GROQ_MODEL não estão definidos neste ambiente.')
  if (!MODEL_PATTERN.test(config.model)) throw new AiError(0, 'INVALID_MODEL', 'GROQ_MODEL tem um formato inválido.')

  const wantsJson = Boolean(options.responseSchema)
  const system = [
    options.system,
    wantsJson
      ? `Responda somente com um objeto JSON válido, sem texto fora dele, seguindo este esquema: ${JSON.stringify(options.responseSchema)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  const body = {
    model: config.model,
    messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: options.prompt }],
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxOutputTokens ?? 1024,
    ...(wantsJson ? { response_format: { type: 'json_object' } } : {}),
    // gpt-oss reasoning tokens count against max_tokens; at the default effort they can crowd out the JSON answer.
    ...(REASONING_MODEL_PATTERN.test(config.model) ? { reasoning_effort: 'low' } : {}),
  }

  let response: Response
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(options.timeoutMs ?? 25_000),
    })
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')
    throw new AiError(0, timedOut ? 'TIMEOUT' : 'NETWORK_ERROR', timedOut ? 'A API da Groq não respondeu a tempo.' : 'Falha de rede ao chamar a API da Groq.')
  }

  const data = (await response.json().catch(() => null)) as GroqResponse | null

  // Groq rejects malformed or truncated JSON-mode output with a 400; surface it as an empty answer so callers can retry.
  if (response.status === 400 && data?.error?.code === 'json_validate_failed') {
    return {
      text: '',
      model: config.model,
      finishReason: 'json_validate_failed',
      usage: { promptTokens: null, outputTokens: null, totalTokens: null },
    }
  }

  if (!response.ok) {
    throw new AiError(
      response.status,
      data?.error?.code ?? data?.error?.type ?? 'UNKNOWN',
      scrubSecrets(data?.error?.message ?? response.statusText ?? 'Erro desconhecido', config.apiKey),
    )
  }

  const choice = data?.choices?.[0]
  return {
    text: (choice?.message?.content ?? '').trim(),
    model: config.model,
    finishReason: choice?.finish_reason ?? null,
    usage: {
      promptTokens: data?.usage?.prompt_tokens ?? null,
      outputTokens: data?.usage?.completion_tokens ?? null,
      totalTokens: data?.usage?.total_tokens ?? null,
    },
  }
}
