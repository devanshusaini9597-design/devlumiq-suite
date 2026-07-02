'use client';

import Navbar from './sections/Navbar';
import Hero from './sections/Hero';
import Features from './sections/Features';
import Modules from './sections/Modules';
import HowItWorks from './sections/HowItWorks';
import DemoCTA from './sections/DemoCTA';
import Testimonials from './sections/Testimonials';
import Pricing from './sections/Pricing';
import Integrations from './sections/Integrations';
import Security from './sections/Security';
import FAQ from './sections/FAQ';
import FinalCTA from './sections/FinalCTA';
import Footer from './sections/Footer';

export default function LandingPage() {
  return (
    <div className="bg-white text-stone-900 overflow-x-hidden font-sans">
      <Navbar />
      <Hero />
      <Features />
      <Modules />
      <HowItWorks />
      <DemoCTA />
      <Testimonials />
      <Pricing />
      <Integrations />
      <Security />
      <FAQ />
      <FinalCTA />
      <Footer />
    </div>
  );
}
