import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"

/**
 * Shared Axios HTTP Client for Django REST Framework (`SessionAuthentication`).
 *
 * - Sends requests with `withCredentials: true` so HTTP-only `sessionid` and
 *   `csrftoken` cookies flow through the Next.js `/api/backend/*` proxy.
 * - Attaches `X-CSRFToken` from the `csrftoken` cookie on mutating requests.
 * - Never stores credentials, access tokens, or refresh tokens in JS storage.
 */

export class ApiRequestError extends Error {
  status: number
  data: unknown

  constructor(message: string, status: number, data?: unknown) {
    super(message)
    this.name = "ApiRequestError"
    this.status = status
    this.data = data
  }
}

type UnauthorizedListener = () => void

const unauthorizedListeners = new Set<UnauthorizedListener>()

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined") return null
  const prefix = `${name}=`
  const parts = document.cookie.split(";")
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length))
    }
  }
  return null
}

function extractDrfErrorMessage(error: AxiosError): string {
  const data = error.response?.data
  if (!data) {
    return error.message || "Network request failed."
  }
  if (typeof data === "string") {
    return data
  }
  if (typeof data === "object" && data !== null) {
    const record = data as Record<string, unknown>
    if (typeof record.detail === "string") {
      return record.detail
    }
    if (Array.isArray(record.non_field_errors) && typeof record.non_field_errors[0] === "string") {
      return record.non_field_errors[0]
    }
    for (const value of Object.values(record)) {
      if (Array.isArray(value) && typeof value[0] === "string") {
        return value[0]
      }
      if (typeof value === "string") {
        return value
      }
    }
  }
  return `Request failed with status ${error.response?.status ?? 500}.`
}

const MUTATING_METHODS = new Set(["post", "put", "patch", "delete"])

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/backend",
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? "get").toLowerCase()
  if (MUTATING_METHODS.has(method)) {
    const csrfToken = readBrowserCookie("csrftoken")
    if (csrfToken) {
      config.headers.set("X-CSRFToken", csrfToken)
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status ?? 0
    const url = error.config?.url ?? ""
    const isAuthProbe =
      url.includes("/users/auth/me") || url.includes("/users/auth/login")

    if ((status === 401 || status === 403) && !isAuthProbe) {
      for (const listener of unauthorizedListeners) {
        listener()
      }
    }

    return Promise.reject(
      new ApiRequestError(extractDrfErrorMessage(error), status, error.response?.data)
    )
  }
)
