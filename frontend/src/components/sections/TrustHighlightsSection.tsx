import {
  HeartHandshake,
  MonitorCheck,
  ShieldCheck,
  Stethoscope,
} from "lucide-react"

import { TRUST_HIGHLIGHTS, type TrustHighlight } from "@/data/clinicData"

function renderTrustIcon(icon: TrustHighlight["icon"]) {
  switch (icon) {
    case "stethoscope":
      return <Stethoscope className="size-5 text-[#087E8B]" />
    case "monitor":
      return <MonitorCheck className="size-5 text-[#087E8B]" />
    case "heart-handshake":
      return <HeartHandshake className="size-5 text-[#087E8B]" />
    case "shield-check":
      return <ShieldCheck className="size-5 text-[#087E8B]" />
  }
}

export function TrustHighlightsSection() {
  return (
    <section
      aria-label="Clinic Trust Highlights"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div
          data-reveal-group
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {TRUST_HIGHLIGHTS.map((item) => (
            <div
              key={item.id}
              data-reveal-item
              className="flex items-start gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#087E8B]/35"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#DFF5F5]">
                {renderTrustIcon(item.icon)}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#16324F]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
