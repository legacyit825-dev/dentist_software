"use client"

import { useEffect, type RefObject } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

export function useHomepageAnimations(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // Subtle hero entrance
        const heroItems = gsap.utils.toArray<HTMLElement>("[data-hero-item]")
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 16,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: "power2.out",
            clearProps: "transform,opacity",
          })
        }

        // Gentle hero dashboard preview / image reveal
        const heroPreview = container.querySelector<HTMLElement>(
          "[data-hero-preview], [data-hero-image]"
        )
        if (heroPreview) {
          gsap.from(heroPreview, {
            y: 14,
            opacity: 0,
            duration: 0.65,
            delay: 0.12,
            ease: "power2.out",
            clearProps: "transform,opacity",
          })
        }

        // Gentle scroll-triggered image reveals
        const revealImages = gsap.utils.toArray<HTMLElement>("[data-reveal-image]")
        for (const imgWrapper of revealImages) {
          gsap.from(imgWrapper, {
            y: 18,
            opacity: 0,
            duration: 0.6,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: imgWrapper,
              start: "top 86%",
              once: true,
            },
          })
        }

        // Scroll-triggered section reveals
        const revealGroups = gsap.utils.toArray<HTMLElement>("[data-reveal-group]")
        for (const group of revealGroups) {
          const items = group.querySelectorAll<HTMLElement>("[data-reveal-item]")
          if (items.length === 0) continue

          gsap.from(items, {
            y: 18,
            opacity: 0,
            duration: 0.5,
            stagger: 0.07,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 86%",
              once: true,
            },
          })
        }
      }, container)

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [containerRef])
}
