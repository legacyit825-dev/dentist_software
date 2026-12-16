import { redirect } from "next/navigation"

export default async function AcceptInviteRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const params = await searchParams
  const token = typeof params.token === "string" ? params.token.trim() : ""

  redirect(
    token
      ? `/activate-account?token=${encodeURIComponent(token)}`
      : "/activate-account"
  )
}
