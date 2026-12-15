import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { getAccessToken, setAccessToken } from './tokenStorage'

export const baseURL = import.meta.env.VITE_API_URL ?? '/api'

export const api = axios.create({ baseURL, withCredentials: true })

api.interceptors.request.use((config) => {
  const accessToken = getAccessToken()
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let refreshPromise: Promise<string> | null = null

// A 401 from login itself means wrong credentials, not an expired token.
function shouldRefreshOn401(url: string): boolean {
  if (!url.includes('/auth/')) return true
  return url.includes('/auth/me') || url.includes('/auth/change-password')
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined
    if (error.response?.status !== 401 || !original || original._retry || !shouldRefreshOn401(original.url ?? '')) throw error
    original._retry = true
    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${baseURL}/auth/refresh`, {}, { withCredentials: true })
          .then((res) => {
            setAccessToken(res.data.accessToken)
            return res.data.accessToken as string
          })
          .finally(() => {
            refreshPromise = null
          })
      }
      const newAccessToken = await refreshPromise
      original.headers.Authorization = `Bearer ${newAccessToken}`
      return api(original)
    } catch (refreshError) {
      setAccessToken(null)
      throw refreshError
    }
  },
)
