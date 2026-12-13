/**
 * Access control and consumption limits for the Studio AI routes.
 *
 * Authentication comes from Vercel Deployment Protection on Preview
 * deployments; these checks add a production kill switch, same-origin
 * enforcement against cross-site calls, bounded request bodies and
 * per-client / global usage caps. Counters live in memory, so they are
 * per server instance and reset on cold starts — which is why generation
 * stays off in production until a persistent limiter is configured.
 */

export type GuardFailure = { ok: false; status: number; code: string; message: string }
export type GuardResult = { ok: true } | GuardFailure

export interface AccessInput {
  method: string
  headers: Headers
  vercelEnv: string | undefined
  /** Explicit opt-in to run generation on production deployments. */
  allowProduction: boolean
}

function requestHost(headers: Headers) {
  return (headers.get('x-forwarded-host') ?? headers.get('host') ?? '').split(',')[0].trim().toLowerCase()
}

export function checkStudioAccess({ method, headers, vercelEnv, allowProduction }: AccessInput): GuardResult {
  if (vercelEnv === 'production' && !allowProduction) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Not found' }
  }

  const host = requestHost(headers)
  const origin = headers.get('origin')
  const fetchSite = headers.get('sec-fetch-site')

  if (origin) {
    let originHost = ''
    try {
      originHost = new URL(origin).host.toLowerCase()
    } catch {
      originHost = ''
    }
    if (!host || originHost !== host) {
      return { ok: false, status: 403, code: 'FORBIDDEN_ORIGIN', message: 'Origem não autorizada.' }
    }
  } else if (method !== 'GET') {
    return { ok: false, status: 403, code: 'FORBIDDEN_ORIGIN', message: 'Origem obrigatória.' }
  }

  const allowedSites = method === 'GET' ? ['same-origin', 'none'] : ['same-origin']
  if (fetchSite && !allowedSites.includes(fetchSite)) {
    return { ok: false, status: 403, code: 'FORBIDDEN_ORIGIN', message: 'Requisição entre sites bloqueada.' }
  }
  return { ok: true }
}

export function clientKey(headers: Headers) {
  const forwarded = headers.get('x-vercel-forwarded-for') ?? headers.get('x-real-ip') ?? headers.get('x-forwarded-for') ?? ''
  return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown'
}

interface Window {
  count: number
  resetAt: number
}

export class FixedWindowLimiter {
  private windows = new Map<string, Window>()
  private readonly limit: number
  private readonly windowMs: number
  private readonly now: () => number

  constructor(limit: number, windowMs: number, now: () => number = Date.now) {
    this.limit = limit
    this.windowMs = windowMs
    this.now = now
  }

  /** Consumes one unit for the key; returns the seconds to wait when the limit is reached. */
  take(key: string): { ok: true } | { ok: false; retryAfterSeconds: number } {
    const now = this.now()
    if (this.windows.size > 5000) {
      for (const [k, w] of this.windows) if (w.resetAt <= now) this.windows.delete(k)
    }
    const current = this.windows.get(key)
    if (!current || current.resetAt <= now) {
      this.windows.set(key, { count: 1, resetAt: now + this.windowMs })
      return { ok: true }
    }
    if (current.count >= this.limit) {
      return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) }
    }
    current.count += 1
    return { ok: true }
  }
}

/** Daily token budget shared by every caller of an instance. */
export class TokenBudget {
  private used = 0
  private resetAt: number
  private readonly maxTokens: number
  private readonly now: () => number

  constructor(maxTokens: number, now: () => number = Date.now) {
    this.maxTokens = maxTokens
    this.now = now
    this.resetAt = now() + 86_400_000
  }

  private roll() {
    if (this.now() >= this.resetAt) {
      this.used = 0
      this.resetAt = this.now() + 86_400_000
    }
  }

  hasRoom(reserve: number) {
    this.roll()
    return this.used + reserve <= this.maxTokens
  }

  record(tokens: number | null, fallback: number) {
    this.roll()
    this.used += tokens ?? fallback
  }
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<{ ok: true; value: unknown } | GuardFailure> {
  const type = request.headers.get('content-type') ?? ''
  if (!type.toLowerCase().startsWith('application/json')) {
    return { ok: false, status: 415, code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Envie JSON.' }
  }
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > maxBytes) {
    return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Dados do produto grandes demais.' }
  }
  if (!request.body) return { ok: false, status: 400, code: 'INVALID_JSON', message: 'JSON inválido.' }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel().catch(() => undefined)
      return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Dados do produto grandes demais.' }
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) }
  } catch {
    return { ok: false, status: 400, code: 'INVALID_JSON', message: 'JSON inválido.' }
  }
}
