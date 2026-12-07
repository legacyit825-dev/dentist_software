import type { StaticImageData } from "next/image"

import heroDentistImg from "@/assets/images/hero-dentist.jpg"
import clinicInteriorImg from "@/assets/images/clinic-interior.jpg"
import dentistOneImg from "@/assets/images/dentist-1.jpg"
import dentistTwoImg from "@/assets/images/dentist-2.jpg"
import dentistThreeImg from "@/assets/images/dentist-3.jpg"

export interface NavItem {
  label: string
  href: string
  id: string
}

export interface TrustHighlight {
  id: string
  title: string
  description: string
  icon: "stethoscope" | "monitor" | "heart-handshake" | "shield-check"
}

export interface DentalService {
  id: string
  title: string
  shortDescription: string
  fullDescription: string
  highlights: string[]
  duration: string
  icon:
    | "stethoscope"
    | "shield-check"
    | "smile"
    | "heart-pulse"
    | "shield-plus"
    | "scan-line"
}

export interface WhyChooseItem {
  id: string
  title: string
  description: string
  icon:
    | "award"
    | "microscope"
    | "shield-check"
    | "user-check"
    | "heart"
}

export interface DentistProfile {
  id: string
  name: string
  designation: string
  specialization: string
  description: string
  image: StaticImageData
  imageAlt: string
}

export interface Testimonial {
  id: string
  name: string
  treatment: string
  rating: number
  quote: string
}

export const CLINIC_INFO = {
  name: "Harborview Dental Clinic",
  shortName: "Harborview",
  subtitle: "Dental Care & Management",
  phone: "(555) 234-8910",
  email: "appointments@harborviewdental.example",
  addressLine1: "420 Harbor Medical Plaza, Suite 210",
  addressLine2: "Portland, OR 97205",
  hours: [
    { days: "Monday - Friday", time: "8:00 AM - 6:00 PM" },
    { days: "Saturday", time: "9:00 AM - 3:00 PM" },
    { days: "Sunday", time: "Closed (Emergency On-Call)" },
  ],
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "#home", id: "home" },
  { label: "About", href: "#about", id: "about" },
  { label: "Services", href: "#services", id: "services" },
  { label: "Our Doctors", href: "#doctors", id: "doctors" },
  { label: "Contact", href: "#contact", id: "contact" },
]

export const HERO_DATA = {
  eyebrow: "Trusted Family & Restorative Dentistry",
  heading: "Quality Dental Care for a Healthier, Brighter Smile.",
  description:
    "Comprehensive preventive, restorative, and cosmetic dental treatments delivered with gentle clinical precision, transparent treatment plans, and modern diagnostic care.",
  primaryCta: "Book an Appointment",
  secondaryCta: "Explore Our Services",
  trustIndicators: [
    "15+ Years Clinical Experience",
    "Digital Diagnostics & Care",
    "Same-Week Appointments",
  ],
  image: heroDentistImg,
  imageAlt:
    "Dentist examining and consulting with a patient in a bright, modern dental treatment room",
}

export const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    id: "professionals",
    title: "Experienced Dental Professionals",
    description:
      "Licensed general dentists and specialists collaborating on evidence-based care.",
    icon: "stethoscope",
  },
  {
    id: "equipment",
    title: "Modern Equipment",
    description:
      "Low-radiation digital imaging and intraoral scanning for accurate diagnosis.",
    icon: "monitor",
  },
  {
    id: "patient-centered",
    title: "Patient-Centered Care",
    description:
      "Clear treatment explanations, transparent pricing, and unhurried appointments.",
    icon: "heart-handshake",
  },
  {
    id: "environment",
    title: "Comfortable Environment",
    description:
      "Calm treatment suites and gentle clinical techniques designed to ease anxiety.",
    icon: "shield-check",
  },
]

export const ABOUT_DATA = {
  eyebrow: "About Our Clinic",
  heading: "Dedicated to Your Dental Health and Confidence.",
  description:
    "At Harborview Dental Clinic, every visit begins with careful listening and a thorough clinical evaluation. Our team combines preventive care with modern restorative techniques to help patients of all ages maintain strong teeth and healthy gums for life.",
  benefits: [
    "Comprehensive digital exams with clear visual treatment walkthroughs",
    "Hospital-grade sterilization and strict infection control protocols",
    "Coordinated scheduling for routine checkups, families, and urgent care",
  ],
  image: clinicInteriorImg,
  imageAlt:
    "Clean modern dental treatment room featuring an ergonomic dental chair, monitor, and natural daylight",
}

export const DENTAL_SERVICES: DentalService[] = [
  {
    id: "general-dentistry",
    title: "General Dentistry",
    shortDescription:
      "Routine oral examinations, digital X-rays, tooth-colored fillings, and preventive care for the whole family.",
    fullDescription:
      "Our general dentistry services focus on early detection and long-term oral health. During each comprehensive exam, our clinicians evaluate tooth enamel, gum health, and bite alignment so minor concerns are addressed early.",
    highlights: [
      "Comprehensive oral exams and low-dose digital X-rays",
      "Tooth-colored composite fillings and conservative restorations",
      "Oral cancer screenings and personalized preventive plans",
    ],
    duration: "45 - 60 mins",
    icon: "stethoscope",
  },
  {
    id: "teeth-cleaning",
    title: "Teeth Cleaning",
    shortDescription:
      "Gentle ultrasonic scaling, plaque and tartar removal, polishing, and periodontal gum health maintenance.",
    fullDescription:
      "Professional dental hygiene visits remove hardened plaque and surface stains that daily brushing cannot reach. Our hygienists tailor every cleaning to your gum sensitivity for a thorough yet comfortable experience.",
    highlights: [
      "Gentle ultrasonic plaque and calculus removal",
      "Enamel polishing and fluoride protection options",
      "Gum pocket measurements and tailored home-care guidance",
    ],
    duration: "45 mins",
    icon: "shield-check",
  },
  {
    id: "cosmetic-dentistry",
    title: "Cosmetic Dentistry",
    shortDescription:
      "Natural-looking teeth whitening, porcelain veneers, and aesthetic bonding tailored to your facial harmony.",
    fullDescription:
      "Subtle aesthetic improvements can restore confidence in your smile without compromising tooth structure. We design conservative cosmetic treatments around your natural tooth shade and proportions.",
    highlights: [
      "Clinically supervised in-office and take-home whitening",
      "Custom porcelain veneers and minimally invasive bonding",
      "Digital shade matching for natural, balanced results",
    ],
    duration: "60 - 90 mins",
    icon: "smile",
  },
  {
    id: "root-canal",
    title: "Root Canal Treatment",
    shortDescription:
      "Comfortable, precise endodontic therapy to relieve toothache, resolve infection, and preserve natural teeth.",
    fullDescription:
      "Modern endodontic treatment relieves pain quickly while saving your natural tooth. Using local anesthesia, digital apex locators, and rotary instrumentation, our team makes root canal care calm and predictable.",
    highlights: [
      "Effective pain relief and thorough canal disinfection",
      "Precision digital imaging before and after treatment",
      "Protective crown restoration planning to prevent fracture",
    ],
    duration: "60 - 90 mins",
    icon: "heart-pulse",
  },
  {
    id: "dental-implants",
    title: "Dental Implants",
    shortDescription:
      "Long-lasting titanium tooth replacements and custom crowns engineered for natural bite strength and aesthetics.",
    fullDescription:
      "Dental implants replace missing tooth roots to restore stable chewing function and preserve jawbone health. From 3D treatment planning to the final custom ceramic crown, every phase is carefully coordinated.",
    highlights: [
      "3D imaging evaluation for accurate implant placement",
      "Single-tooth implants and implant-supported bridges",
      "Custom-milled crowns matched to surrounding teeth",
    ],
    duration: "Consultation & Staged Care",
    icon: "shield-plus",
  },
  {
    id: "orthodontic-treatment",
    title: "Orthodontic Treatment",
    shortDescription:
      "Clear aligners and modern orthodontic care to gently align teeth and improve bite function at any age.",
    fullDescription:
      "Proper tooth alignment supports healthier gums, easier cleaning, and balanced jaw comfort. We provide both discreet clear aligner therapy and structured orthodontic monitoring for teens and adults.",
    highlights: [
      "Digital intraoral scans with no messy putty impressions",
      "Clear aligners and traditional orthodontic options",
      "Retention planning to keep your alignment stable",
    ],
    duration: "45 min Consultation",
    icon: "scan-line",
  },
]

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    id: "experienced-dentists",
    title: "Experienced Dentists",
    description:
      "Board-certified clinicians with advanced training across general, restorative, and aesthetic care.",
    icon: "award",
  },
  {
    id: "modern-technology",
    title: "Modern Technology",
    description:
      "Digital radiography and 3D diagnostics for faster appointments and precise treatment planning.",
    icon: "microscope",
  },
  {
    id: "hygiene-standards",
    title: "Strict Hygiene Standards",
    description:
      "Autoclave instrument sterilization and clinical sanitation exceeding CDC and ADA guidelines.",
    icon: "shield-check",
  },
  {
    id: "personalized-care",
    title: "Personalized Care",
    description:
      "Individualized treatment roadmaps built around your health goals, timeline, and budget.",
    icon: "user-check",
  },
  {
    id: "comfortable-environment",
    title: "Comfortable Environment",
    description:
      "Warm, calm clinical suites with attentive staff focused on stress-free dental visits.",
    icon: "heart",
  },
]

export const DENTISTS: DentistProfile[] = [
  {
    id: "dr-elena-martinez",
    name: "Dr. Elena Martinez, DDS",
    designation: "Lead General & Cosmetic Dentist",
    specialization: "Preventive & Aesthetic Dentistry",
    description:
      "With over 14 years in clinical practice, Dr. Martinez focuses on conservative restorations, smile design, and long-term preventive care for families.",
    image: dentistOneImg,
    imageAlt: "Portrait of Dr. Elena Martinez, DDS, wearing a white dental coat",
  },
  {
    id: "dr-daniel-patel",
    name: "Dr. Daniel Patel, DMD",
    designation: "Implant & Restorative Specialist",
    specialization: "Endodontics & Dental Implants",
    description:
      "Dr. Patel specializes in pain-managed root canal therapy, dental implant placement, and complex restorative rehabilitation using digital 3D planning.",
    image: dentistTwoImg,
    imageAlt: "Portrait of Dr. Daniel Patel, DMD, in a white clinical coat",
  },
  {
    id: "dr-sophia-rodriguez",
    name: "Dr. Sophia Rodriguez, DDS",
    designation: "Orthodontic & Pediatric Dentist",
    specialization: "Clear Aligners & Family Care",
    description:
      "Known for her calm chairside manner, Dr. Rodriguez leads our clear aligner programs and gentle pediatric checkups for children and adults.",
    image: dentistThreeImg,
    imageAlt: "Portrait of Dr. Sophia Rodriguez, DDS, smiling in teal clinical scrubs",
  },
]

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "testimonial-1",
    name: "Rachel Thompson",
    treatment: "Routine Checkup & Cleaning",
    rating: 5,
    quote:
      "Everyone at Harborview made me feel completely at ease. Dr. Martinez walked me through my digital X-rays step by step and never rushed my questions.",
  },
  {
    id: "testimonial-2",
    name: "Marcus Bennett",
    treatment: "Root Canal & Crown",
    rating: 5,
    quote:
      "I came in with severe tooth pain and was seen the next morning. The root canal procedure was remarkably gentle, and the follow-up care was attentive.",
  },
  {
    id: "testimonial-3",
    name: "Hannah Takahashi",
    treatment: "Clear Aligner Orthodontics",
    rating: 5,
    quote:
      "The clinic is spotless, appointments always start on time, and scheduling checkups for both me and my kids has been effortless from day one.",
  },
]
