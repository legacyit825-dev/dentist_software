"use client"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap"

export interface FadeUpOptions {
  y?: number
  x?: number
  delay?: number
  duration?: number
  ease?: string
  trigger?: gsap.DOMTarget
  start?: string
  immediate?: boolean
  clearProps?: string
}

/**
 * Calm vertical/horizontal reveal preset using transform + opacity only.
 */
export function fadeUp(target: gsap.TweenTarget, options: FadeUpOptions = {}) {
  const {
    y = MOTION_CONFIG.distances.revealY,
    x = 0,
    delay = 0,
    duration = scaledDuration(MOTION_CONFIG.durations.normal),
    ease = MOTION_CONFIG.eases.out,
    trigger,
    start = MOTION_CONFIG.scrollTrigger.start,
    immediate = false,
    clearProps = "transform",
  } = options

  const vars: gsap.TweenVars = {
    opacity: 0,
    y,
    x,
    delay,
    duration,
    ease,
    clearProps,
  }

  if (!immediate && trigger) {
    vars.scrollTrigger = {
      trigger,
      start,
      once: MOTION_CONFIG.scrollTrigger.once,
    }
  }

  return gsap.from(target, vars)
}

export interface StaggerInOptions {
  y?: number
  delay?: number
  duration?: number
  stagger?: number
  ease?: string
  trigger?: gsap.DOMTarget
  start?: string
  immediate?: boolean
  useBatch?: boolean
}

/**
 * Staggered reveal preset for lists, card grids, and grouped metrics.
 * Supports ScrollTrigger.batch() so multi-row grids animate row-by-row cleanly.
 */
export function staggerIn(targets: gsap.DOMTarget, options: StaggerInOptions = {}) {
  const {
    y = MOTION_CONFIG.distances.revealY,
    delay = 0,
    duration = scaledDuration(MOTION_CONFIG.durations.normal),
    stagger = MOTION_CONFIG.staggers.normal,
    ease = MOTION_CONFIG.eases.out,
    trigger,
    start = MOTION_CONFIG.scrollTrigger.start,
    immediate = false,
    useBatch = true,
  } = options

  if (immediate || !trigger) {
    return gsap.from(targets, {
      opacity: 0,
      y,
      delay,
      duration,
      stagger,
      ease,
      clearProps: "transform",
    })
  }

  if (useBatch) {
    gsap.set(targets, { opacity: 0, y })
    return ScrollTrigger.batch(targets, {
      start,
      once: MOTION_CONFIG.scrollTrigger.once,
      interval: MOTION_CONFIG.staggers.batchInterval,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration,
          stagger,
          delay,
          ease,
          overwrite: "auto",
          clearProps: "transform",
        })
      },
    })
  }

  return gsap.from(targets, {
    opacity: 0,
    y,
    delay,
    duration,
    stagger,
    ease,
    clearProps: "transform",
    scrollTrigger: {
      trigger,
      start,
      once: MOTION_CONFIG.scrollTrigger.once,
    },
  })
}

export interface RevealTextOptions {
  type?: "lines" | "words" | "lines,words"
  mask?: "lines" | "words"
  delay?: number
  duration?: number
  stagger?: number
  ease?: string
  trigger?: gsap.DOMTarget
  start?: string
  immediate?: boolean
}

/**
 * Masked SplitText reveal preset keeping text accessible and layout-stable.
 */
export function revealText(target: gsap.DOMTarget, options: RevealTextOptions = {}) {
  const {
    type = "lines,words",
    mask = "lines",
    delay = 0,
    duration = scaledDuration(MOTION_CONFIG.durations.heroSplit),
    stagger = MOTION_CONFIG.staggers.heroLines,
    ease = MOTION_CONFIG.eases.expo,
    trigger,
    start = MOTION_CONFIG.scrollTrigger.start,
    immediate = false,
  } = options

  const split = SplitText.create(target, {
    type,
    mask,
    aria: "auto",
  })

  const animatedTargets = split.lines.length > 0 ? split.lines : split.words

  const tweenVars: gsap.TweenVars = {
    yPercent: 108,
    opacity: 0,
    delay,
    duration,
    stagger,
    ease,
    clearProps: "transform",
  }

  if (!immediate && trigger) {
    tweenVars.scrollTrigger = {
      trigger,
      start,
      once: MOTION_CONFIG.scrollTrigger.once,
    }
  }

  const tween = gsap.from(animatedTargets, tweenVars)
  return { split, tween }
}

export interface CounterOptions {
  from?: number
  to: number
  decimals?: number
  duration?: number
  delay?: number
  prefix?: string
  suffix?: string
  localeFormat?: boolean
  trigger?: gsap.DOMTarget
  immediate?: boolean
}

/**
 * Smooth numerical counter tween updating target textContent cleanly.
 */
export function counter(element: HTMLElement, options: CounterOptions) {
  const {
    from = 0,
    to,
    decimals = 0,
    duration = scaledDuration(MOTION_CONFIG.durations.counter),
    delay = 0,
    prefix = "",
    suffix = "",
    localeFormat = true,
    trigger,
    immediate = false,
  } = options

  const formatValue = (val: number) => {
    const fixed = decimals > 0 ? Number(val.toFixed(decimals)) : Math.round(val)
    const formatted = localeFormat
      ? fixed.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : fixed.toFixed(decimals)
    return `${prefix}${formatted}${suffix}`
  }

  const state = { val: from }
  element.textContent = formatValue(from)

  const vars: gsap.TweenVars = {
    val: to,
    duration,
    delay,
    ease: MOTION_CONFIG.eases.out,
    onUpdate: () => {
      element.textContent = formatValue(state.val)
    },
    onComplete: () => {
      element.textContent = formatValue(to)
    },
  }

  if (!immediate && trigger) {
    vars.scrollTrigger = {
      trigger,
      start: MOTION_CONFIG.scrollTrigger.earlyStart,
      once: MOTION_CONFIG.scrollTrigger.once,
    }
  }

  return gsap.to(state, vars)
}

/**
 * Soft height/opacity crossfade for dynamic panels & tab switches.
 */
export function tabCrossfade(target: gsap.TweenTarget) {
  return gsap.fromTo(
    target,
    { opacity: 0, y: 8 },
    {
      opacity: 1,
      y: 0,
      duration: scaledDuration(MOTION_CONFIG.durations.fast),
      ease: MOTION_CONFIG.eases.out,
      clearProps: "transform",
    }
  )
}

/**
 * Refreshes ScrollTrigger positions safely after route enters or font/image settling.
 */
export function refreshScrollTriggersSafe(): void {
  if (typeof window === "undefined") return
  requestAnimationFrame(() => {
    ScrollTrigger.refresh()
  })
}
