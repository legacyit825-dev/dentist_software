"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { FAQ_ITEM_IDS, type FaqItemId } from "@/data/marketingData"

export function FaqSection() {
  const t = useTranslations("Faq")
  const [openId, setOpenId] = useState<FaqItemId | null>("what-is-platform")

  function toggleItem(id: FaqItemId) {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <section
      id="faq"
      className="border-t border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="mb-12">
          <div data-reveal-item>
            <SectionHeader
              eyebrow={t("eyebrow")}
              title={t("heading")}
              description={t("description")}
            />
          </div>
        </div>

        <div
          data-reveal-group
          className="mx-auto max-w-3xl divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]"
        >
          {FAQ_ITEM_IDS.map((itemId) => {
            const isOpen = openId === itemId
            return (
              <div key={itemId} data-reveal-item className="bg-white first:rounded-t-2xl last:rounded-b-2xl">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${itemId}`}
                  onClick={() => toggleItem(itemId)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#F8FAFC]/70 focus-visible:outline-2 focus-visible:outline-[#087E8B]"
                >
                  <span className="text-sm font-semibold text-[#16324F] sm:text-base">
                    {t(`items.${itemId}.question`)}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-[#087E8B] transition-transform duration-200",
                      isOpen ? "rotate-180" : "rotate-0"
                    )}
                  />
                </button>

                <div
                  id={`faq-panel-${itemId}`}
                  className={cn(
                    "grid transition-all duration-200 ease-out",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm leading-relaxed text-[#64748B]">
                      {t(`items.${itemId}.answer`)}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
