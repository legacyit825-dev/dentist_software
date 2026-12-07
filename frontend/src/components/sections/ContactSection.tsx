"use client"

import { useState, type FormEvent } from "react"
import {
  CheckCircle2,
  Clock,
  Info,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
} from "lucide-react"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CLINIC_INFO } from "@/data/clinicData"

interface InquiryFormState {
  name: string
  email: string
  phone: string
  message: string
}

export function ContactSection() {
  const [formState, setFormState] = useState<InquiryFormState>({
    name: "",
    email: "",
    phone: "",
    message: "",
  })
  const [submitted, setSubmitted] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !formState.name.trim() ||
      !formState.email.trim() ||
      !formState.message.trim()
    ) {
      setErrorMessage("Please provide your name, email address, and inquiry message.")
      return
    }
    setErrorMessage("")
    // Backend integration point: POST contact inquiry payload to clinic messaging API.
    setSubmitted(true)
  }

  function handleReset() {
    setFormState({ name: "", email: "", phone: "", message: "" })
    setSubmitted(false)
    setErrorMessage("")
  }

  return (
    <section
      id="contact"
      className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="mb-12">
          <div data-reveal-item>
            <SectionHeader
              eyebrow="Contact & Location"
              title="Visit or Message Our Dental Clinic"
              description="Have a question about dental treatments, insurance, or scheduling? Reach our front-desk team by phone, email, or the inquiry form below."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left column: Clinic Info & Map Placeholder */}
          <div data-reveal-group className="flex flex-col gap-6 lg:col-span-6">
            <Card
              data-reveal-item
              className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0"
            >
              <CardContent className="grid grid-cols-1 gap-6 px-6 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#DFF5F5]">
                    <MapPin className="size-4 text-[#087E8B]" />
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-[#16324F]">Clinic Address</p>
                    <p className="text-[#64748B]">{CLINIC_INFO.addressLine1}</p>
                    <p className="text-[#64748B]">{CLINIC_INFO.addressLine2}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#DFF5F5]">
                    <Phone className="size-4 text-[#087E8B]" />
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-[#16324F]">Phone & Email</p>
                    <p>
                      <a
                        href={`tel:${CLINIC_INFO.phone.replace(/[^+\d]/g, "")}`}
                        className="text-[#64748B] transition-colors hover:text-[#087E8B]"
                      >
                        {CLINIC_INFO.phone}
                      </a>
                    </p>
                    <p className="break-all">
                      <a
                        href={`mailto:${CLINIC_INFO.email}`}
                        className="text-[#64748B] transition-colors hover:text-[#087E8B]"
                      >
                        {CLINIC_INFO.email}
                      </a>
                    </p>
                  </div>
                </div>
              </CardContent>

              <div className="mx-6 mt-5 border-t border-[#E2E8F0] pt-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#DFF5F5]">
                    <Clock className="size-4 text-[#087E8B]" />
                  </div>
                  <div className="w-full space-y-2 text-sm">
                    <p className="font-semibold text-[#16324F]">Opening Hours</p>
                    <dl className="space-y-1.5">
                      {CLINIC_INFO.hours.map((entry) => (
                        <div
                          key={entry.days}
                          className="flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <dt className="text-[#64748B]">{entry.days}</dt>
                          <dd className="font-medium text-[#16324F]">{entry.time}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            </Card>

            {/* Clean Clinic Map Placeholder */}
            <Card
              data-reveal-item
              className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white py-0 ring-0"
            >
              <div className="relative flex min-h-56 flex-col items-center justify-center bg-[#DFF5F5]/65 p-6 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-full border border-[#087E8B]/20 bg-white text-[#087E8B] shadow-xs">
                  <MapPin className="size-5" />
                </div>
                <p className="text-sm font-semibold text-[#16324F]">
                  {CLINIC_INFO.name} — Clinic Map Placeholder
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#64748B]">
                  {CLINIC_INFO.addressLine1}, {CLINIC_INFO.addressLine2}. Patient parking
                  available on Level P1 with wheelchair-accessible elevator access.
                </p>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(
                    `${CLINIC_INFO.addressLine1} ${CLINIC_INFO.addressLine2}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#087E8B] transition-colors hover:border-[#087E8B] hover:bg-[#DFF5F5]"
                >
                  <Navigation className="size-3.5" />
                  <span>Open in Maps</span>
                </a>
              </div>
            </Card>
          </div>

          {/* Right column: Contact Inquiry Form */}
          <div data-reveal-group className="lg:col-span-6">
            <Card
              data-reveal-item
              className="h-full rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0"
            >
              <CardHeader className="px-6 pb-2">
                <CardTitle className="flex items-center gap-2 text-lg font-semibold text-[#16324F]">
                  <Mail className="size-5 text-[#087E8B]" />
                  Send Us an Inquiry
                </CardTitle>
                <p className="text-sm text-[#64748B]">
                  Leave your contact details and our reception coordinator will reply
                  during clinic hours.
                </p>
              </CardHeader>

              <CardContent className="px-6 pt-2">
                {submitted ? (
                  <div className="space-y-4 pt-2">
                    <div className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5] p-4 text-[#16324F]">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#087E8B]" />
                        <div className="space-y-1 text-sm">
                          <p className="font-semibold">Inquiry ready for submission</p>
                          <p className="text-[#16324F]/85">
                            Thank you, {formState.name}. Your message has been prepared
                            for our front-desk team.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                      <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                      <span>
                        Backend integration note: connect this form handler to your
                        clinic inquiry API endpoint to deliver messages and log patient
                        requests.
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleReset}
                      className="border-[#E2E8F0] text-[#16324F]"
                    >
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    <div className="space-y-1.5">
                      <Label htmlFor="contact-name" className="text-[#16324F]">
                        Full Name *
                      </Label>
                      <Input
                        id="contact-name"
                        placeholder="Your full name"
                        value={formState.name}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-email" className="text-[#16324F]">
                          Email Address *
                        </Label>
                        <Input
                          id="contact-email"
                          type="email"
                          placeholder="you@example.com"
                          value={formState.email}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, email: e.target.value }))
                          }
                          className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-phone" className="text-[#16324F]">
                          Phone Number
                        </Label>
                        <Input
                          id="contact-phone"
                          type="tel"
                          placeholder="(555) 123-4567"
                          value={formState.phone}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-message" className="text-[#16324F]">
                        How Can We Help? *
                      </Label>
                      <Textarea
                        id="contact-message"
                        rows={4}
                        placeholder="Ask about an appointment, treatment option, or insurance coverage..."
                        value={formState.message}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, message: e.target.value }))
                        }
                        className="border-[#E2E8F0] bg-white text-[#16324F]"
                        required
                      />
                    </div>

                    {errorMessage ? (
                      <p
                        className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                        role="alert"
                      >
                        {errorMessage}
                      </p>
                    ) : null}

                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-xs text-[#64748B]">
                        Backend API integration required for live delivery.
                      </span>
                      <Button
                        type="submit"
                        className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
                      >
                        <Send className="size-4" />
                        <span>Send Inquiry</span>
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
