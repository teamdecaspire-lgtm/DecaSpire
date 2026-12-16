import { env } from '../../config/env'
import { HttpError } from '../../utils/HttpError'

// Server-to-server client for the Artz by Gayathiri site. It only ever talks to
// that site's /api/integration/studio API with the shared key — never to its
// database — so each product can live and deploy anywhere on its own.
async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const { url, key } = env.artistPortfolio
  if (!key) throw new HttpError(503, 'Artz by Gayathiri is not connected (no ARTIST_PORTFOLIO_STUDIO_KEY set)')
  let res: Response
  try {
    res = await fetch(`${url}/api/integration/studio${path}`, {
      method: init?.method ?? 'GET',
      headers: { 'X-Studio-Key': key, 'Content-Type': 'application/json' },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw new HttpError(502, 'Could not reach the Artz by Gayathiri site')
  }
  if (!res.ok) throw new HttpError(res.status === 404 ? 404 : 502, `Artz by Gayathiri answered ${res.status}`)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const artistPortfolio = {
  snapshot: () => call<Record<string, unknown>>('/snapshot'),
  feedback: () => call<unknown[]>('/feedback'),
  setFeedbackStatus: (id: string, status: string) =>
    call<unknown>(`/feedback/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
  removeFeedback: (id: string) => call<void>(`/feedback/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  siteRequests: () => call<unknown[]>('/site-requests'),
  setRequestStatus: (id: string, status: string) =>
    call<unknown>(`/site-requests/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
  removeRequest: (id: string) => call<void>(`/site-requests/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
