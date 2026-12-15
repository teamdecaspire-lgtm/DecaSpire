import { authClient } from './authClient'

// Neon issues a short-lived JWT for the signed-in session; fetch one per call
// (the SDK caches it) so the backend can verify it.
export async function getAccessToken(): Promise<string | null> {
  // In @neon/auth the session's token field carries the JWT for the backend.
  const { data } = await authClient.getSession()
  return data?.session?.token ?? null
}
