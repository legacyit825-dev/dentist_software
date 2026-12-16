import { NextRequest, NextResponse } from "next/server"
import nodemailer from "nodemailer"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
  configured: boolean
}

interface VerifiedActor {
  email: string
  clinicName: string
  canInvite: boolean
}

function getBackendOrigin(): string {
  const configured =
    process.env.BACKEND_API_URL ??
    process.env.NEXT_PUBLIC_API_ORIGIN ??
    "http://127.0.0.1:8000"
  return configured.replace(/\/+$/, "")
}

function getSmtpConfig(): SmtpConfig {
  const host = (
    process.env.SMTP_HOST ||
    process.env.EMAIL_HOST ||
    "smtp.gmail.com"
  ).trim()
  const port = Number(process.env.SMTP_PORT || process.env.EMAIL_PORT || 587)
  const secure =
    process.env.SMTP_SECURE === "true" ||
    process.env.EMAIL_USE_SSL === "true" ||
    port === 465
  const user = (
    process.env.SMTP_USER ||
    process.env.EMAIL_HOST_USER ||
    ""
  ).trim()
  const pass = (
    process.env.SMTP_APP_PASSWORD ||
    process.env.SMTP_PASS ||
    process.env.EMAIL_HOST_PASSWORD ||
    ""
  ).trim()
  const from = (
    process.env.SMTP_FROM ||
    process.env.DEFAULT_FROM_EMAIL ||
    user
  ).trim()

  return {
    host,
    port: Number.isNaN(port) ? 587 : port,
    secure,
    user,
    pass,
    from: from || user,
    configured: Boolean(host && user && pass),
  }
}

async function verifyAuthenticatedStaffAdmin(
  authHeader: string | null
): Promise<VerifiedActor | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }
  try {
    const res = await fetch(`${getBackendOrigin()}/v1/users/auth/me/`, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
      cache: "no-store",
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      email?: string
      is_active?: boolean
      clinic?: { name?: string } | null
      role?: { slug?: string } | null
      permissions?: string[]
    }
    if (!data.is_active || !data.clinic) return null
    const roleSlug = (data.role?.slug ?? "").toLowerCase()
    const perms = Array.isArray(data.permissions) ? data.permissions : []
    const canInvite =
      roleSlug === "clinic-admin" ||
      roleSlug === "clinic_admin" ||
      perms.includes("staff-manage")

    return {
      email: data.email ?? "",
      clinicName: data.clinic.name ?? "Dentora Clinic",
      canInvite,
    }
  } catch {
    return null
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function buildInvitationEmail(params: {
  locale: "en" | "es"
  clinicName: string
  recipientEmail: string
  recipientName: string
  roleName: string
  activationUrl: string
  expiresAt?: string
}) {
  const {
    locale,
    clinicName,
    recipientEmail,
    recipientName,
    roleName,
    activationUrl,
    expiresAt,
  } = params
  const greetingName = recipientName.trim() || recipientEmail
  const safeGreeting = escapeHtml(greetingName)
  const safeClinic = escapeHtml(clinicName)
  const safeRole = escapeHtml(roleName)
  const safeUrl = escapeHtml(activationUrl)
  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleDateString(locale === "es" ? "es-ES" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : ""

  if (locale === "es") {
    const subject = `Invitación para unirte a ${clinicName} en Dentora`
    const text = [
      `Hola ${greetingName},`,
      "",
      `Has sido invitado a unirte a ${clinicName} como ${roleName} en Dentora.`,
      "",
      `Activa tu cuenta usando Google o creando una contraseña en el siguiente enlace:`,
      activationUrl,
      formattedExpiry ? `\nEsta invitación vence el ${formattedExpiry}.` : "",
      "",
      "Si no esperabas esta invitación, puedes ignorar este correo.",
    ].join("\n")

    const html = `
      <div style="background-color:#F8FAFC;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16324F;">
        <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
          <div style="background:#16324F;padding:20px 24px;">
            <span style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:-0.01em;">Dentora</span>
          </div>
          <div style="padding:28px 24px;">
            <p style="margin:0 0 12px;font-size:15px;">Hola <strong>${safeGreeting}</strong>,</p>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#64748B;">
              Has sido invitado a unirte al equipo de <strong style="color:#16324F;">${safeClinic}</strong> con el rol de <strong style="color:#087E8B;">${safeRole}</strong>.
            </p>
            <div style="margin:24px 0;">
              <a href="${safeUrl}" style="display:inline-block;background:#087E8B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:8px;">
                Activar Cuenta de Personal
              </a>
            </div>
            <p style="margin:0 0 8px;font-size:12px;color:#64748B;">
              O copia y pega este enlace en tu navegador:
            </p>
            <p style="margin:0 0 16px;font-size:12px;word-break:break-all;color:#087E8B;">
              <a href="${safeUrl}" style="color:#087E8B;">${safeUrl}</a>
            </p>
            ${
              formattedExpiry
                ? `<p style="margin:0 0 12px;font-size:12px;color:#64748B;">Válido hasta: <strong>${escapeHtml(formattedExpiry)}</strong>.</p>`
                : ""
            }
            <p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
              Puedes aceptar la invitación con Google o creando tu contraseña en el portal de activación.
            </p>
          </div>
        </div>
      </div>
    `
    return { subject, text, html }
  }

  const subject = `Invitation to join ${clinicName} on Dentora`
  const text = [
    `Hi ${greetingName},`,
    "",
    `You have been invited to join ${clinicName} as ${roleName} on Dentora.`,
    "",
    "Activate your staff account using Google or by setting a password here:",
    activationUrl,
    formattedExpiry ? `\nThis invitation expires on ${formattedExpiry}.` : "",
    "",
    "If you were not expecting this invitation, you can safely ignore this email.",
  ].join("\n")

  const html = `
    <div style="background-color:#F8FAFC;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16324F;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
        <div style="background:#16324F;padding:20px 24px;">
          <span style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:-0.01em;">Dentora</span>
        </div>
        <div style="padding:28px 24px;">
          <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${safeGreeting}</strong>,</p>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#64748B;">
            You have been invited to join <strong style="color:#16324F;">${safeClinic}</strong> as <strong style="color:#087E8B;">${safeRole}</strong>.
          </p>
          <div style="margin:24px 0;">
            <a href="${safeUrl}" style="display:inline-block;background:#087E8B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:8px;">
              Activate Staff Account
            </a>
          </div>
          <p style="margin:0 0 8px;font-size:12px;color:#64748B;">
            Or copy and paste this link into your browser:
          </p>
          <p style="margin:0 0 16px;font-size:12px;word-break:break-all;color:#087E8B;">
            <a href="${safeUrl}" style="color:#087E8B;">${safeUrl}</a>
          </p>
          ${
            formattedExpiry
              ? `<p style="margin:0 0 12px;font-size:12px;color:#64748B;">Invitation expires on <strong>${escapeHtml(formattedExpiry)}</strong>.</p>`
              : ""
          }
          <p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
            You can accept the invitation with Google or by setting a password on the activation page.
          </p>
        </div>
      </div>
    </div>
  `
  return { subject, text, html }
}

export async function GET(req: NextRequest) {
  const actor = await verifyAuthenticatedStaffAdmin(
    req.headers.get("authorization")
  )
  if (!actor) {
    return NextResponse.json({ detail: "Authentication required." }, { status: 401 })
  }

  const smtp = getSmtpConfig()
  return NextResponse.json({
    configured: smtp.configured,
    host: smtp.host,
    senderEmail: smtp.configured ? smtp.user : null,
  })
}

export async function POST(req: NextRequest) {
  const actor = await verifyAuthenticatedStaffAdmin(
    req.headers.get("authorization")
  )
  if (!actor) {
    return NextResponse.json({ detail: "Authentication required." }, { status: 401 })
  }
  if (!actor.canInvite) {
    return NextResponse.json(
      { detail: "You do not have permission to send staff invitations." },
      { status: 403 }
    )
  }

  let body: {
    email?: string
    name?: string
    roleName?: string
    token?: string
    expiresAt?: string
    locale?: string
  }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return NextResponse.json({ detail: "Invalid request payload." }, { status: 400 })
  }

  const recipientEmail = (body.email ?? "").trim()
  const token = (body.token ?? "").trim()
  const roleName = (body.roleName ?? "Staff").trim()
  const recipientName = (body.name ?? "").trim()
  const locale: "en" | "es" = body.locale === "es" ? "es" : "en"

  if (!recipientEmail || !token) {
    return NextResponse.json(
      { detail: "Recipient email and invitation token are required." },
      { status: 400 }
    )
  }

  const smtp = getSmtpConfig()
  if (!smtp.configured) {
    return NextResponse.json({
      sent: false,
      configured: false,
      reason: "smtp_not_configured",
    })
  }

  const origin =
    (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/+$/, "") ||
    req.nextUrl.origin
  const activationUrl = `${origin}/activate-account?token=${encodeURIComponent(token)}`

  const { subject, text, html } = buildInvitationEmail({
    locale,
    clinicName: actor.clinicName,
    recipientEmail,
    recipientName,
    roleName,
    activationUrl,
    expiresAt: body.expiresAt,
  })

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    })

    const info = await transporter.sendMail({
      from: `"${actor.clinicName} via Dentora" <${smtp.from}>`,
      to: recipientEmail,
      subject,
      text,
      html,
    })

    return NextResponse.json({
      sent: true,
      configured: true,
      messageId: info.messageId,
      recipient: recipientEmail,
    })
  } catch (err) {
    console.error("Gmail SMTP send error:", err)
    return NextResponse.json(
      {
        sent: false,
        configured: true,
        error:
          "Gmail SMTP delivery failed. Verify your Gmail address and App Password in frontend/.env.",
      },
      { status: 502 }
    )
  }
}
