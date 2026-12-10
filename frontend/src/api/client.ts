const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5080').replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>
  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type TokenProvider = () => string | null
let getToken: TokenProvider = () => null
let onUnauthorized: () => void = () => {}

export function configureApiClient(opts: { getToken: TokenProvider; onUnauthorized: () => void }) {
  getToken = opts.getToken
  onUnauthorized = opts.onUnauthorized
}

const RETRYABLE = new Set([502, 503, 504])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function apiFetch<T>(path: string, init: RequestInit = {}, retries = 2): Promise<T> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...init, headers })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    if (retries > 0 && (!init.method || init.method === 'GET')) {
      await sleep(400 * (3 - retries))
      return apiFetch<T>(path, init, retries - 1)
    }
    throw new ApiError(0, 'No se pudo conectar con el servidor. Verifique su conexión.')
  }

  if (RETRYABLE.has(res.status) && retries > 0 && (!init.method || init.method === 'GET')) {
    await sleep(400 * (3 - retries))
    return apiFetch<T>(path, init, retries - 1)
  }

  if (res.status === 204) return undefined as T

  const body = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized()
    const message =
      body?.detail ?? body?.title ??
      (res.status === 429 ? 'Demasiadas solicitudes, espere un momento.' : `Error ${res.status}`)
    throw new ApiError(res.status, message, body?.errors ?? {})
  }
  return body as T
}
