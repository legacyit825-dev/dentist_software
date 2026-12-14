"use client"

import { useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { Reveal } from "@/components/animations/Reveal"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SectionHeader } from "@/components/shared/SectionHeader"
import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { FAQ_ITEM_IDS, type FaqItemId } from "@/data/marketingData"
import { gsap, useGSAP } from "@/lib/gsap"

export function FaqSection() {
  const t = useTranslations("Faq")
  const [openId, setOpenId] = useState<FaqItemId | null>("what-is-platform")
  const listRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(false)

  useGSAP(
    () => {
      const container = listRef.current
      if (!container) return

      const panels = container.querySelectorAll<HTMLElement>("[data-faq-panel]")
      const mm = gsap.matchMedia()

      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        panels.forEach((panel) => {
          const itemId = panel.dataset.faqPanel as FaqItemId
          const isOpen = openId === itemId
          const content = panel.firstElementChild as HTMLElement | null

          if (!mountedRef.current) {
            gsap.set(panel, {
              height: isOpen ? "auto" : 0,
              opacity: isOpen ? 1 : 0,
              overflow: "hidden",
            })
          } else if (isOpen) {
            gsap.fromTo(
              panel,
              { height: panel.offsetHeight, opacity: 0.4 },
              {
                height: "auto",
                opacity: 1,
                duration: scaledDuration(MOTION_CONFIG.durations.accordion),
                ease: MOTION_CONFIG.eases.out,
                overwrite: true,
              }
            )
            if (content) {
              gsap.fromTo(
                content,
                { y: -4 },
                { y: 0, duration: scaledDuration(0.28), ease: MOTION_CONFIG.eases.out }
              )
            }
          } else {
            gsap.to(panel, {
              height: 0,
              opacity: 0,
              duration: scaledDuration(0.28),
              ease: MOTION_CONFIG.eases.inOut,
              overwrite: true,
            })
          }
        })
        mountedRef.current = true
      })

      mm.add(MOTION_CONFIG.media.reducedMotion, () => {
        panels.forEach((panel) => {
          const itemId = panel.dataset.faqPanel as FaqItemId
          const isOpen = openId === itemId
          gsap.set(panel, {
            height: isOpen ? "auto" : 0,
            opacity: isOpen ? 1 : 0,
            overflow: "hidden",
          })
        })
        mountedRef.current = true
      })
    },
    { scope: listRef, dependencies: [openId] }
  )

  function toggleItem(id: FaqItemId) {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <section
      id="faq"
      className="border-t border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-12">
          <SectionHeader
            eyebrow={t("eyebrow")}
            title={t("heading")}
            description={t("description")}
          />
        </Reveal>

        <div ref={listRef}>
          <StaggerGroup
            useBatch
            stagger={0.05}
            className="mx-auto max-w-3xl divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]"
          >
            {FAQ_ITEM_IDS.map((itemId) => {
              const isOpen = openId === itemId
              return (
                <div
                  key={itemId}
                  className="bg-white first:rounded-t-2xl last:rounded-b-2xl"
                >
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
                        "size-4 shrink-0 text-[#087E8B] transition-transform duration-300 ease-out",
                        isOpen ? "rotate-180" : "rotate-0"
                      )}
                    />
                  </button>

                  <div
                    id={`faq-panel-${itemId}`}
                    data-faq-panel={itemId}
                    aria-hidden={!isOpen}
                    className="overflow-hidden"
                  >
                    <div>
                      <p className="px-6 pb-5 text-sm leading-relaxed text-[#64748B]">
                        {t(`items.${itemId}.answer`)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </StaggerGroup>
        </div>
      </div>
    </section>
  )
}
