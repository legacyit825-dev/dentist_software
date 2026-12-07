import type { StaticImageData } from "next/image"

import clinicInteriorImg from "@/assets/images/clinic-interior.jpg"
import dentistOneImg from "@/assets/images/dentist-1.jpg"
import dentistTwoImg from "@/assets/images/dentist-2.jpg"
import dentistThreeImg from "@/assets/images/dentist-3.jpg"
import heroDentistImg from "@/assets/images/hero-dentist.jpg"

export type NavKey = "home" | "about" | "services" | "doctors" | "contact"

export interface NavItem {
  id: string
  href: string
  key: NavKey
}

export type TrustHighlightId =
  | "professionals"
  | "equipment"
  | "patientCentered"
  | "environment"

export interface TrustHighlightConfig {
  id: TrustHighlightId
  icon: "stethoscope" | "monitor" | "heart-handshake" | "shield-check"
}

export type ServiceId =
  | "general-dentistry"
  | "teeth-cleaning"
  | "cosmetic-dentistry"
  | "root-canal"
  | "dental-implants"
  | "orthodontic-treatment"

export interface ServiceConfig {
  id: ServiceId
  icon:
    | "stethoscope"
    | "shield-check"
    | "smile"
    | "heart-pulse"
    | "shield-plus"
    | "scan-line"
}

export type WhyChooseId =
  | "experienced-dentists"
  | "modern-technology"
  | "hygiene-standards"
  | "personalized-care"
  | "comfortable-environment"

export interface WhyChooseConfig {
  id: WhyChooseId
  icon: "award" | "microscope" | "shield-check" | "user-check" | "heart"
}

export type DentistId =
  | "dr-elena-martinez"
  | "dr-daniel-patel"
  | "dr-sophia-rodriguez"

export interface DentistConfig {
  id: DentistId
  image: StaticImageData
}

export type TestimonialId =
  | "testimonial-1"
  | "testimonial-2"
  | "testimonial-3"

export interface TestimonialConfig {
  id: TestimonialId
  rating: number
}

export const CLINIC_INFO = {
  phone: "(555) 234-8910",
  email: "appointments@harborviewdental.example",
  addressLine1: "420 Harbor Medical Plaza, Suite 210",
  addressLine2: "Portland, OR 97205",
}

export const NAV_ITEMS: NavItem[] = [
  { id: "home", href: "#home", key: "home" },
  { id: "about", href: "#about", key: "about" },
  { id: "services", href: "#services", key: "services" },
  { id: "doctors", href: "#doctors", key: "doctors" },
  { id: "contact", href: "#contact", key: "contact" },
]

export const HERO_IMAGE = heroDentistImg
export const ABOUT_IMAGE = clinicInteriorImg

export const TRUST_HIGHLIGHTS: TrustHighlightConfig[] = [
  { id: "professionals", icon: "stethoscope" },
  { id: "equipment", icon: "monitor" },
  { id: "patientCentered", icon: "heart-handshake" },
  { id: "environment", icon: "shield-check" },
]

export const DENTAL_SERVICES: ServiceConfig[] = [
  { id: "general-dentistry", icon: "stethoscope" },
  { id: "teeth-cleaning", icon: "shield-check" },
  { id: "cosmetic-dentistry", icon: "smile" },
  { id: "root-canal", icon: "heart-pulse" },
  { id: "dental-implants", icon: "shield-plus" },
  { id: "orthodontic-treatment", icon: "scan-line" },
]

export const WHY_CHOOSE_ITEMS: WhyChooseConfig[] = [
  { id: "experienced-dentists", icon: "award" },
  { id: "modern-technology", icon: "microscope" },
  { id: "hygiene-standards", icon: "shield-check" },
  { id: "personalized-care", icon: "user-check" },
  { id: "comfortable-environment", icon: "heart" },
]

export const DENTISTS: DentistConfig[] = [
  { id: "dr-elena-martinez", image: dentistOneImg },
  { id: "dr-daniel-patel", image: dentistTwoImg },
  { id: "dr-sophia-rodriguez", image: dentistThreeImg },
]

export const TESTIMONIALS: TestimonialConfig[] = [
  { id: "testimonial-1", rating: 5 },
  { id: "testimonial-2", rating: 5 },
  { id: "testimonial-3", rating: 5 },
]
