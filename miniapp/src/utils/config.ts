/**
 * Runtime config from Vite env (see .env.development / .env.production).
 * Do not hardcode production hosts here.
 */
const raw = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '')

function resolveApiBaseUrl(): string {
  if (import.meta.env.PROD) {
    if (!raw || !/^https:\/\//i.test(raw)) {
      throw new Error(
        'Fatal: VITE_API_BASE_URL is required and must use HTTPS in production.',
      )
    }
    return raw
  }

  // Development only (stripped from production builds by Vite)
  return raw || 'http://localhost:3000/api'
}

export const API_BASE_URL = resolveApiBaseUrl()

export const TOKEN_KEY = '88bi8_mini_token'
export const USER_KEY = '88bi8_mini_user'
