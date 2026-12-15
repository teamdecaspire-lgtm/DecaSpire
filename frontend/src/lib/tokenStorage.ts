// In-memory only — never localStorage — so an XSS bug can read at most the
// current short-lived access token, not a long-lived credential. See
// AuthContext's mount effect for how a page reload re-establishes this via
// the httpOnly refresh cookie.
let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null) {
  accessToken = token
}
