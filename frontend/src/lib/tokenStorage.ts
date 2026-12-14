/**
 * Centralized JWT token persistence for SimpleJWT authentication.
 *
 * NOTE: The Django backend returns `{ access, refresh }` in JSON response bodies
 * rather than setting HttpOnly JWT cookies. Tokens are stored isolated here so
 * they can be switched cleanly if HttpOnly cookie delivery is added on the backend.
 */

const ACCESS_TOKEN_KEY = "dentalops.auth.access"
const REFRESH_TOKEN_KEY = "dentalops.auth.refresh"

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setTokens(access: string, refresh?: string | null): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, access)
    if (refresh) {
      window.localStorage.setItem(REFRESH_TOKEN_KEY, refresh)
    }
  } catch {
    // Ignore storage quota errors in restricted browser modes.
  }
}

export function clearTokens(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY)
    window.localStorage.removeItem(REFRESH_TOKEN_KEY)
  } catch {
    // Ignore storage access errors.
  }
}

export function hasStoredAuthTokens(): boolean {
  return Boolean(getAccessToken() || getRefreshToken())
}
