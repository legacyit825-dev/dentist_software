/**
 * Global GSAP & motion tuning configuration.
 *
 * Adjust durations, eases, staggers, or distances here to scale the motion
 * pacing across every marketing, authentication, and dashboard route.
 */
export const MOTION_CONFIG = {
  /** Primary global duration multiplier (1 = default calm healthcare tempo) */
  speedScale: 1,
  durations: {
    fast: 0.35,
    normal: 0.65,
    moderate: 0.8,
    slow: 1.05,
    heroSplit: 0.85,
    counter: 1.15,
    routeEnter: 0.45,
    modal: 0.28,
    accordion: 0.36,
  },
  eases: {
    out: "power3.out",
    inOut: "power2.inOut",
    expo: "expo.out",
    subtleSpring: "back.out(1.2)",
  },
  staggers: {
    tight: 0.045,
    normal: 0.08,
    relaxed: 0.12,
    heroLines: 0.09,
    batchInterval: 0.12,
  },
  distances: {
    revealY: 22,
    revealSubtleY: 14,
    revealX: 24,
    routeY: 10,
    hoverLiftY: -4,
    magneticStrength: 0.22,
    tiltMaxDeg: 3.5,
  },
  scrollTrigger: {
    start: "top 86%",
    earlyStart: "top 92%",
    once: true,
  },
  media: {
    desktopHover: "(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)",
    motionAllowed: "(prefers-reduced-motion: no-preference)",
    mobileOnly: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
    reducedMotion: "(prefers-reduced-motion: reduce)",
  },
} as const

export function scaledDuration(seconds: number): number {
  return seconds * MOTION_CONFIG.speedScale
}
