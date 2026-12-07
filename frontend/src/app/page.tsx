import type { Metadata } from "next"

import { AboutSection } from "@/components/sections/AboutSection"
import { AppointmentCtaSection } from "@/components/sections/AppointmentCtaSection"
import { ContactSection } from "@/components/sections/ContactSection"
import { DentistsSection } from "@/components/sections/DentistsSection"
import { Footer } from "@/components/sections/Footer"
import { HeroSection } from "@/components/sections/HeroSection"
import { Navbar } from "@/components/sections/Navbar"
import { ServicesSection } from "@/components/sections/ServicesSection"
import { TestimonialsSection } from "@/components/sections/TestimonialsSection"
import { TrustHighlightsSection } from "@/components/sections/TrustHighlightsSection"
import { WhyChooseUsSection } from "@/components/sections/WhyChooseUsSection"
import { HomeAnimationsShell } from "@/components/shared/HomeAnimationsShell"
import { ClinicModalProvider } from "@/providers/ClinicModalProvider"

export const metadata: Metadata = {
  title: "Harborview Dental Clinic | Quality Dental Care",
  description:
    "Quality dental care for a healthier, brighter smile. Book general, preventive, cosmetic, endodontic, implant, and orthodontic consultations.",
}

export default function HomePage() {
  return (
    <ClinicModalProvider>
      <HomeAnimationsShell>
        <Navbar />
        <main>
          <HeroSection />
          <TrustHighlightsSection />
          <AboutSection />
          <ServicesSection />
          <WhyChooseUsSection />
          <DentistsSection />
          <AppointmentCtaSection />
          <TestimonialsSection />
          <ContactSection />
        </main>
        <Footer />
      </HomeAnimationsShell>
    </ClinicModalProvider>
  )
}
