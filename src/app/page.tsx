"use client";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Hero from "./sections/Hero";
import Stats from "./sections/Stats";
import ProductShowcase from "./sections/ProductShowcase";
import UnifiedSuite from "./sections/UnifiedSuite";
import IndustriesSection from "./sections/Industries";
import BentoFeatures from "./sections/BentoFeatures";
import TechStack from "./sections/TechStack";
import ComparisonSection from "./sections/Comparison";
import IntegrationsSection from "./sections/Integrations";
import SecurityDeepDive from "./sections/SecurityDeepDive";
import EnterpriseFeatures from "./sections/EnterpriseFeatures";
import EcosystemSection from "./sections/Ecosystem";
import CodebaseMetrics from "./sections/CodebaseMetrics";
import ArchitectureExplorer from "./sections/ArchitectureExplorer";
import DeploymentPlaybook from "./sections/DeploymentPlaybook";
import WhatsIncluded from "./sections/WhatsIncluded";
import CmsServices from "./sections/CmsServices";
import HowItWorks from "./sections/HowItWorks";
import WhyDevLumiq from "./sections/WhyDevLumiq";
import TestimonialsSection from "./sections/Testimonials";
import ChangelogPreview from "./sections/ChangelogPreview";
import Licensing from "./sections/Licensing";
import DemoCTA from "./sections/DemoCTA";
import FAQ from "./sections/FAQ";
import FinalCTA from "./sections/FinalCTA";
import { SHOW_SOURCE_LANDING } from "@/lib/landing-mode";

export default function Home() {
  return (
    <main className="relative overflow-x-clip w-full min-w-0">
      <Navbar />
      <Hero />
      <Stats />
      <ProductShowcase />
      <UnifiedSuite />
      <IndustriesSection />
      <BentoFeatures />
      {SHOW_SOURCE_LANDING && <TechStack />}
      {SHOW_SOURCE_LANDING && <ComparisonSection />}
      <IntegrationsSection />
      <SecurityDeepDive />
      <EnterpriseFeatures />
      {SHOW_SOURCE_LANDING && <EcosystemSection />}
      {SHOW_SOURCE_LANDING && (
        <>
          <CodebaseMetrics />
          <ArchitectureExplorer />
          <DeploymentPlaybook />
          <WhatsIncluded />
        </>
      )}
      <CmsServices />
      <HowItWorks />
      {SHOW_SOURCE_LANDING && <WhyDevLumiq />}
      <TestimonialsSection />
      {SHOW_SOURCE_LANDING && <ChangelogPreview />}
      {SHOW_SOURCE_LANDING && <Licensing />}
      {SHOW_SOURCE_LANDING && <DemoCTA />}
      <FAQ />
      <FinalCTA />
      <Footer />
    </main>
  );
}
