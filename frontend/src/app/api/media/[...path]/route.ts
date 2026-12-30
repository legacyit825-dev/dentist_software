import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function getBackendOrigin(): string {
  const configured =
    process.env.BACKEND_API_URL ??
    process.env.NEXT_PUBLIC_API_ORIGIN ??
    "http://127.0.0.1:8000"
  return configured.replace(/\/+$/, "")
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params
  if (!path || path.length === 0 || path.some((seg) => seg === "..")) {
    return NextResponse.json({ detail: "Invalid media path." }, { status: 400 })
  }

  const targetUrl = `${getBackendOrigin()}/media/${path.map(encodeURIComponent).join("/")}`

  try {
    const upstream = await fetch(targetUrl, {
      method: "GET",
      cache: "no-store",
    })

    if (!upstream.ok) {
      return new NextResponse(null, { status: upstream.status })
    }

    const headers = new Headers()
    const contentType = upstream.headers.get("content-type")
    if (contentType) {
      headers.set("content-type", contentType)
    }
    headers.set("cache-control", "public, max-age=31536000, immutable")

    const body = await upstream.arrayBuffer()
    return new NextResponse(body, {
      status: upstream.status,
      headers,
    })
  } catch {
    return NextResponse.json(
      { detail: "Unable to load media file from backend." },
      { status: 502 }
    )
  }
}
