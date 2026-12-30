import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"

import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/tokenStorage"

/**
 * Centralized Axios HTTP Client configured for Django REST Framework + SimpleJWT.
 *
 * Features:
 * - Reads API base URL from `NEXT_PUBLIC_API_BASE_URL` (defaults to `/api/backend` Next.js proxy -> `/v1/*`).
 * - Automatically injects `Authorization: Bearer <access>` header.
 * - Single-flight JWT refresh queue on `401 Unauthorized` (calls `POST /users/auth/token/refresh/`)
 *   supporting `ROTATE_REFRESH_TOKENS = True` without simultaneous duplicate refresh calls or infinite loops.
 * - Parses Django's uniform error envelope `{"detail": string, "errors": object | null}` into `ApiRequestError`.
 */

export type FieldErrorMap = Record<string, string[]>

export class ApiRequestError extends Error {
  status: number
  fieldErrors: FieldErrorMap | null
  data: unknown

  constructor(
    message: string,
    status: number,
    fieldErrors: FieldErrorMap | null = null,
    data?: unknown
  ) {
    super(message)
    this.name = "ApiRequestError"
    this.status = status
    this.fieldErrors = fieldErrors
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

function notifyUnauthorized(): void {
  for (const listener of unauthorizedListeners) {
    listener()
  }
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

function normalizeFieldErrors(raw: unknown): FieldErrorMap | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const result: FieldErrorMap = {}
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(val)) {
      result[key] = val.map((item) => String(item))
    } else if (typeof val === "string") {
      result[key] = [val]
    }
  }
  return Object.keys(result).length > 0 ? result : null
}

function extractDrfError(error: AxiosError): {
  message: string
  fieldErrors: FieldErrorMap | null
} {
  if (!error.response) {
    if (error.code === "ECONNABORTED") {
      return {
        message: "The server took too long to respond. Please try again.",
        fieldErrors: null,
      }
    }
    return {
      message: "Unable to connect to the server. Please check your connection and try again.",
      fieldErrors: null,
    }
  }

  const data = error.response.data
  if (typeof data === "string" && data.trim()) {
    return { message: data, fieldErrors: null }
  }

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>
    const fieldErrors = normalizeFieldErrors(record.errors)

    if (fieldErrors) {
      const firstField = Object.values(fieldErrors)[0]?.[0]
      if (firstField) {
        return { message: firstField, fieldErrors }
      }
    }

    if (typeof record.detail === "string" && record.detail.trim()) {
      return { message: record.detail, fieldErrors }
    }

    if (
      Array.isArray(record.non_field_errors) &&
      typeof record.non_field_errors[0] === "string"
    ) {
      return {
        message: record.non_field_errors[0],
        fieldErrors: normalizeFieldErrors(record),
      }
    }

    const legacyFields = normalizeFieldErrors(record)
    if (legacyFields) {
      const firstMsg = Object.values(legacyFields)[0]?.[0]
      if (firstMsg) {
        return { message: firstMsg, fieldErrors: legacyFields }
      }
    }
  }

  return {
    message: `Request failed with status ${error.response.status}.`,
    fieldErrors: null,
  }
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/backend"

function formatEndpointUrl(url: string): string {
  const isExternalOrigin = API_BASE_URL.startsWith("http")
  const [pathPart, queryPart] = url.split("?")
  const normalizedPath = isExternalOrigin
    ? pathPart.endsWith("/")
      ? pathPart
      : `${pathPart}/`
    : pathPart.replace(/\/+$/, "") || "/"
  return queryPart ? `${normalizedPath}?${queryPart}` : normalizedPath
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
})

let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise
  }

  const refresh = getRefreshToken()
  if (!refresh) {
    clearTokens()
    throw new Error("No refresh token available.")
  }

  refreshPromise = axios
    .post<{ access: string; refresh?: string }>(
      `${API_BASE_URL}${formatEndpointUrl("/users/auth/token/refresh")}`,
      { refresh },
      {
        timeout: 15000,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    )
    .then((response) => {
      const { access, refresh: rotatedRefresh } = response.data
      if (!access) {
        throw new Error("Your session has expired. Please sign in again.")
      }
      setTokens(access, rotatedRefresh ?? refresh)
      return access
    })
    .catch((err) => {
      clearTokens()
      notifyUnauthorized()
      throw err
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (config.url) {
    config.url = formatEndpointUrl(config.url)
  }
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type")
  }
  const accessToken = getAccessToken()
  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`)
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined
    const status = error.response?.status ?? 0
    const url = originalRequest?.url ?? ""

    const isAuthEndpoint =
      url.includes("/users/auth/login") ||
      url.includes("/users/auth/google") ||
      url.includes("/users/auth/signup") ||
      url.includes("/users/invitations/accept") ||
      url.includes("/users/auth/token/refresh") ||
      url.includes("/users/auth/logout") ||
      url.includes("/users/auth/password-reset")

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      getRefreshToken()
    ) {
      originalRequest._retry = true
      try {
        const nextAccessToken = await refreshAccessToken()
        originalRequest.headers.set("Authorization", `Bearer ${nextAccessToken}`)
        return apiClient(originalRequest)
      } catch (refreshError) {
        const extracted = extractDrfError(refreshError as AxiosError)
        return Promise.reject(
          new ApiRequestError(
            extracted.message || "Your session has expired. Please sign in again.",
            401,
            extracted.fieldErrors
          )
        )
      }
    }

    if (status === 401 && !isAuthEndpoint) {
      clearTokens()
      notifyUnauthorized()
    }

    const { message, fieldErrors } = extractDrfError(error)
    return Promise.reject(
      new ApiRequestError(message, status, fieldErrors, error.response?.data)
    )
  }
)
