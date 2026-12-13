import 'server-only'
import { AiError } from './errors'
import { generateContent as generateWithGemini, getGeminiConfig, type GenerateOptions, type GenerateResult } from './gemini'
import { generateWithGroq, getGroqConfig } from './groq'

export type AiProviderName = 'gemini' | 'groq'

const PROVIDER_LABELS: Record<AiProviderName, string> = { gemini: 'Gemini', groq: 'Groq' }

/** AI_PROVIDER selects the provider; Gemini remains the default when it is unset. */
export function resolveProvider(): { name: AiProviderName | null; raw: string } {
  const raw = process.env.AI_PROVIDER?.trim().toLowerCase() ?? ''
  if (!raw) return { name: 'gemini', raw }
  if (raw === 'gemini' || raw === 'groq') return { name: raw, raw }
  return { name: null, raw }
}

export function getProviderStatus() {
  const { name } = resolveProvider()
  if (!name) return { provider: null, label: null, model: null, configured: false }
  const config = name === 'groq' ? getGroqConfig() : getGeminiConfig()
  return { provider: name, label: PROVIDER_LABELS[name], model: config?.model ?? null, configured: Boolean(config) }
}

export async function generateText(options: GenerateOptions): Promise<GenerateResult & { provider: AiProviderName; label: string }> {
  const { name } = resolveProvider()
  if (!name) throw new AiError(0, 'INVALID_PROVIDER', 'AI_PROVIDER tem um valor não suportado. Use "groq" ou "gemini".')
  const result = name === 'groq' ? await generateWithGroq(options) : await generateWithGemini(options)
  return { ...result, provider: name, label: PROVIDER_LABELS[name] }
}
