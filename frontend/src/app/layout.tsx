import type { Metadata } from "next"
import type { ReactNode } from "react"

import { QueryProvider } from "@/providers/QueryProvider"

import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Harborview Dental Clinic | Quality Dental Care",
    template: "%s | Harborview Dental Clinic",
  },
  description:
    "Harborview Dental Clinic provides comprehensive, patient-centered general, cosmetic, restorative, and orthodontic dental care.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  )
}
