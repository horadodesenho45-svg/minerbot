import 'server-only'

/**
 * Minimal server-side client for the Gemini API (Google AI Studio key).
 * Only plain text generation is used: no grounding, tools or other billed
 * add-ons. The key never leaves the server and is scrubbed from any error.
 */

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const MODEL_PATTERN = /^[a-z0-9][a-z0-9.\-]{1,79}$/i

export class GeminiError extends Error {
  constructor(
    /** HTTP status returned by the API, or 0 when the request never reached it. */
    readonly httpStatus: number,
    /** Google RPC status, e.g. RESOURCE_EXHAUSTED, PERMISSION_DENIED. */
    readonly apiStatus: string,
    message: string,
  ) {
    super(message)
    this.name = 'GeminiError'
  }
}

interface GeminiConfig {
  apiKey: string
  model: string
}

export function getGeminiConfig(): GeminiConfig | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  const model = process.env.GEMINI_MODEL?.trim()
  if (!apiKey || !model) return null
  return { apiKey, model }
}

function scrub(text: string, apiKey: string) {
  return text
    .split(apiKey)
    .join('[redacted]')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[redacted]')
    .slice(0, 600)
}

export interface GenerateOptions {
  system?: string
  prompt: string
  /** Gemini OpenAPI-subset schema; enables JSON output when present. */
  responseSchema?: Record<string, unknown>
  maxOutputTokens?: number
  temperature?: number
  timeoutMs?: number
}

export interface GenerateResult {
  text: string
  model: string
  finishReason: string | null
  usage: { promptTokens: number | null; outputTokens: number | null; totalTokens: number | null }
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[]
  promptFeedback?: { blockReason?: string }
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number }
  error?: { code?: number; status?: string; message?: string }
}

export async function generateContent(options: GenerateOptions): Promise<GenerateResult> {
  const config = getGeminiConfig()
  if (!config) throw new GeminiError(0, 'NOT_CONFIGURED', 'GEMINI_API_KEY ou GEMINI_MODEL não estão definidos neste ambiente.')
  if (!MODEL_PATTERN.test(config.model)) throw new GeminiError(0, 'INVALID_MODEL', 'GEMINI_MODEL tem um formato inválido.')

  const body = {
    ...(options.system ? { systemInstruction: { parts: [{ text: options.system }] } } : {}),
    contents: [{ role: 'user', parts: [{ text: options.prompt }] }],
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: options.maxOutputTokens ?? 1024,
      ...(options.responseSchema
        ? { responseMimeType: 'application/json', responseSchema: options.responseSchema }
        : {}),
    },
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}/${encodeURIComponent(config.model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': config.apiKey },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(options.timeoutMs ?? 25_000),
    })
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')
    throw new GeminiError(0, timedOut ? 'TIMEOUT' : 'NETWORK_ERROR', timedOut ? 'A API do Gemini não respondeu a tempo.' : 'Falha de rede ao chamar a API do Gemini.')
  }

  const data = (await response.json().catch(() => null)) as GeminiResponse | null

  if (!response.ok) {
    throw new GeminiError(
      response.status,
      data?.error?.status ?? 'UNKNOWN',
      scrub(data?.error?.message ?? response.statusText ?? 'Erro desconhecido', config.apiKey),
    )
  }

  if (data?.promptFeedback?.blockReason) {
    throw new GeminiError(200, 'BLOCKED', `Pedido bloqueado pelo filtro de segurança (${data.promptFeedback.blockReason}).`)
  }

  const candidate = data?.candidates?.[0]
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('')
    .trim()

  return {
    text,
    model: config.model,
    finishReason: candidate?.finishReason ?? null,
    usage: {
      promptTokens: data?.usageMetadata?.promptTokenCount ?? null,
      outputTokens: data?.usageMetadata?.candidatesTokenCount ?? null,
      totalTokens: data?.usageMetadata?.totalTokenCount ?? null,
    },
  }
}

export function geminiErrorPayload(error: unknown) {
  if (error instanceof GeminiError) {
    return { httpStatus: error.httpStatus, code: error.apiStatus, message: error.message }
  }
  return { httpStatus: 0, code: 'INTERNAL', message: 'Erro inesperado ao processar a resposta do Gemini.' }
}
