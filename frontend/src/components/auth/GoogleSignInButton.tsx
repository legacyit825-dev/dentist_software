"use client"

import { useEffect, useRef, useState } from "react"
import { Globe } from "lucide-react"
import { cn } from "cn"

interface GoogleCredentialResponse {
  credential?: string
  select_by?: string
}

interface GoogleIdConfiguration {
  client_id: string
  callback: (response: GoogleCredentialResponse) => void
  context?: "signin" | "signup" | "use"
  ux_mode?: "popup" | "redirect"
  auto_select?: boolean
  cancel_on_tap_outside?: boolean
}

interface GoogleButtonConfiguration {
  type?: "standard" | "icon"
  theme?: "outline" | "filled_blue" | "filled_black"
  size?: "large" | "medium" | "small"
  text?: "signin_with" | "signup_with" | "continue_with" | "signin"
  shape?: "rectangular" | "pill" | "circle" | "square"
  logo_alignment?: "left" | "center"
  width?: number
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: GoogleIdConfiguration) => void
          renderButton: (
            parent: HTMLElement,
            options: GoogleButtonConfiguration
          ) => void
        }
      }
    }
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client"

let gsiScriptPromise: Promise<void> | null = null

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Sign-In requires a browser environment."))
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve()
  }
  if (gsiScriptPromise) {
    return gsiScriptPromise
  }

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    )
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve()
        return
      }
      existing.addEventListener("load", () => resolve(), { once: true })
      existing.addEventListener(
        "error",
        () => {
          gsiScriptPromise = null
          reject(new Error("Failed to load Google Sign-In script."))
        },
        { once: true }
      )
      return
    }

    const script = document.createElement("script")
    script.src = GIS_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gsiScriptPromise = null
      reject(new Error("Failed to load Google Sign-In script."))
    }
    document.head.appendChild(script)
  })

  return gsiScriptPromise
}

export interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void
  onError?: (message: string) => void
  text?: "signin_with" | "signup_with" | "continue_with"
  context?: "signin" | "signup" | "use"
  disabled?: boolean
  loadingLabel?: string
  clientId?: string
  className?: string
}

export function GoogleSignInButton({
  onCredential,
  onError,
  text = "continue_with",
  context = "signin",
  disabled = false,
  loadingLabel,
  clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
  className,
}: GoogleSignInButtonProps) {
  const resolvedClientId = clientId.trim()
  const hostRef = useRef<HTMLDivElement>(null)
  const buttonContainerRef = useRef<HTMLDivElement>(null)
  const onCredentialRef = useRef(onCredential)
  const onErrorRef = useRef(onError)
  const initializedConfigRef = useRef<string>("")

  const [scriptState, setScriptState] = useState<"loading" | "ready" | "error">(
    "loading"
  )
  const [buttonWidth, setButtonWidth] = useState<number>(360)

  useEffect(() => {
    onCredentialRef.current = onCredential
    onErrorRef.current = onError
  }, [onCredential, onError])

  useEffect(() => {
    const host = hostRef.current
    if (!host || typeof ResizeObserver === "undefined") return

    const updateWidth = () => {
      const measured = Math.floor(host.getBoundingClientRect().width)
      if (measured > 0) {
        const clamped = Math.min(Math.max(measured, 220), 400)
        setButtonWidth((prev) => (prev === clamped ? prev : clamped))
      }
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!resolvedClientId) {
      return
    }

    let cancelled = false

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return
        const gsiId = window.google?.accounts?.id
        const container = buttonContainerRef.current
        if (!gsiId || !container) {
          setScriptState("error")
          onErrorRef.current?.("Google Identity Services could not be initialized.")
          return
        }

        const configKey = `${resolvedClientId}:${context}`
        if (initializedConfigRef.current !== configKey) {
          gsiId.initialize({
            client_id: resolvedClientId,
            context,
            ux_mode: "popup",
            cancel_on_tap_outside: true,
            callback: (response) => {
              if (response.credential) {
                onCredentialRef.current(response.credential)
              } else {
                onErrorRef.current?.(
                  "Google did not return a valid ID token. Please try again."
                )
              }
            },
          })
          initializedConfigRef.current = configKey
        }

        container.innerHTML = ""
        gsiId.renderButton(container, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          logo_alignment: "left",
          width: buttonWidth,
        })

        setScriptState("ready")
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setScriptState("error")
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load Google Sign-In script."
        onErrorRef.current?.(message)
      })

    return () => {
      cancelled = true
    }
  }, [resolvedClientId, context, text, buttonWidth])

  if (!resolvedClientId) {
    return (
      <div
        className={cn(
          "flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#64748B]",
          className
        )}
      >
        <Globe className="size-4 text-[#64748B]" />
        <span>Google Client ID not configured (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`)</span>
      </div>
    )
  }

  return (
    <div ref={hostRef} className={cn("relative w-full", className)}>
      <div
        className={cn(
          "flex w-full items-center justify-center transition-opacity",
          scriptState === "ready" ? "min-h-[42px]" : "h-0 overflow-hidden opacity-0",
          disabled ? "pointer-events-none opacity-60" : "opacity-100"
        )}
      >
        <div ref={buttonContainerRef} className="flex justify-center" />
      </div>

      {scriptState === "loading" ? (
        <div className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
          <Globe className="size-4 animate-pulse text-[#087E8B]" />
          <span>Loading Google Sign-In...</span>
        </div>
      ) : null}

      {scriptState === "error" ? (
        <div className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#64748B]">
          <Globe className="size-4 text-[#64748B]" />
          <span>Google Sign-In unavailable (check network or blockers)</span>
        </div>
      ) : null}

      {disabled && loadingLabel ? (
        <div className="mt-1.5 text-center text-xs font-medium text-[#087E8B]">
          {loadingLabel}
        </div>
      ) : null}
    </div>
  )
}
