export class AiError extends Error {
  /** HTTP status returned by the API, or 0 when the request never reached it. */
  readonly httpStatus: number
  /** Provider status/code, e.g. RESOURCE_EXHAUSTED, invalid_api_key, rate_limit_exceeded. */
  readonly apiStatus: string

  // Explicit fields instead of parameter properties so Node's type stripping can run this file in tests.
  constructor(httpStatus: number, apiStatus: string, message: string) {
    super(message)
    this.name = 'AiError'
    this.httpStatus = httpStatus
    this.apiStatus = apiStatus
  }
}

export function aiErrorPayload(error: unknown) {
  if (error instanceof AiError) {
    return { httpStatus: error.httpStatus, code: error.apiStatus, message: error.message }
  }
  return { httpStatus: 0, code: 'INTERNAL', message: 'Erro inesperado ao processar a resposta da IA.' }
}

/** Removes the key itself and any known key shapes before an API message reaches the client. */
export function scrubSecrets(text: string, apiKey: string) {
  return text
    .split(apiKey)
    .join('[redacted]')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[redacted]')
    .replace(/gsk_[0-9A-Za-z]{20,}/g, '[redacted]')
    .slice(0, 600)
}
