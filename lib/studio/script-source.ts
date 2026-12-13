import type { ScriptSource, VideoScript } from './types'

/**
 * Resolves which generator produced a script, including projects saved before
 * the source field existed (template) and before Groq was tracked: those AI
 * scripts were always stamped "gemini" without a model, so their real
 * provider is unknown.
 */
export function scriptSourceOf(script: Pick<VideoScript, 'origin' | 'source'>): ScriptSource {
  if (script.source) return script.source
  if (script.origin === 'gemini' || script.origin === 'groq') return script.origin
  return 'template'
}

export function isAiSource(source: ScriptSource): source is 'gemini' | 'groq' {
  return source === 'gemini' || source === 'groq'
}

export function scriptProviderLabel(script: Pick<VideoScript, 'origin' | 'source' | 'model'>): string {
  const source = scriptSourceOf(script)
  if (source === 'template') return 'Template local'
  if (!script.model) return 'IA (provedor não registrado)'
  return source === 'groq' ? 'Groq' : 'Gemini'
}
