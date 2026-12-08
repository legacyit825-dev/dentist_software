import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
  "origin",
  "referer",
])

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length",
  "set-cookie",
])

function getBackendOrigin(): string {
  const configured =
    process.env.BACKEND_API_URL ??
    process.env.NEXT_PUBLIC_API_ORIGIN ??
    "http://127.0.0.1:8000"
  return configured.replace(/\/+$/, "")
}

function buildTargetUrl(req: NextRequest, pathSegments: string[]): string {
  const backendOrigin = getBackendOrigin()
  const joined = pathSegments.join("/")
  // Django routers and URLs expect trailing slashes cleanly unless hitting a file extension.
  const needsTrailingSlash = joined.length > 0 && !joined.includes(".")
  const normalizedPath = needsTrailingSlash ? `${joined}/` : joined
  const search = req.nextUrl.search
  return `${backendOrigin}/v1/${normalizedPath}${search}`
}

function sanitizeSetCookieForProxy(cookieHeader: string, isHttpsRequest: boolean): string {
  // Strip explicit Domain so HTTP-only sessionid and csrftoken remain scoped to the Next.js origin.
  let cleaned = cookieHeader.replace(/;\s*Domain=[^;]+/gi, "")
  if (!isHttpsRequest) {
    cleaned = cleaned.replace(/;\s*Secure/gi, "")
  }
  return cleaned
}

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params
  const targetUrl = buildTargetUrl(req, path)
  const backendOrigin = getBackendOrigin()

  const forwardHeaders = new Headers()
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value)
    }
  })

  // Provide matching same-backend Origin/Referer so Django CsrfViewMiddleware
  // validates X-CSRFToken against the forwarded csrftoken cookie cleanly.
  forwardHeaders.set("Origin", backendOrigin)
  forwardHeaders.set("Referer", `${backendOrigin}/`)

  const method = req.method.toUpperCase()
  const hasBody = method !== "GET" && method !== "HEAD"
  const body = hasBody ? await req.arrayBuffer() : undefined

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body: hasBody && body && body.byteLength > 0 ? body : undefined,
      redirect: "manual",
      cache: "no-store",
    })

    const responseHeaders = new Headers()
    upstream.headers.forEach((value, key) => {
      if (!HOP_BY_HOP_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.set(key, value)
      }
    })

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https"

    const setCookies =
      typeof upstream.headers.getSetCookie === "function"
        ? upstream.headers.getSetCookie()
        : []

    for (const cookie of setCookies) {
      responseHeaders.append(
        "set-cookie",
        sanitizeSetCookieForProxy(cookie, isHttps)
      )
    }

    const payload = await upstream.arrayBuffer()
    return new NextResponse(
      upstream.status === 204 || upstream.status === 304 ? null : payload,
      {
        status: upstream.status,
        headers: responseHeaders,
      }
    )
  } catch {
    return NextResponse.json(
      {
        detail:
          "Unable to reach Django backend API. Ensure the backend server is running.",
      },
      { status: 502 }
    )
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context)
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context)
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context)
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context)
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context)
}

export async function OPTIONS(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context)
}
