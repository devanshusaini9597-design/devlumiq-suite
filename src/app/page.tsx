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
import HowItWorks from "./sections/HowItWorks";
import WhyDevLumiq from "./sections/WhyDevLumiq";
import TestimonialsSection from "./sections/Testimonials";
import ChangelogPreview from "./sections/ChangelogPreview";
import Licensing from "./sections/Licensing";
import DemoCTA from "./sections/DemoCTA";
import FAQ from "./sections/FAQ";
import FinalCTA from "./sections/FinalCTA";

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
      <TechStack />
      <ComparisonSection />
      <IntegrationsSection />
      <SecurityDeepDive />
      <EnterpriseFeatures />
      <EcosystemSection />
      <CodebaseMetrics />
      <ArchitectureExplorer />
      <DeploymentPlaybook />
      <WhatsIncluded />
      <HowItWorks />
      <WhyDevLumiq />
      <TestimonialsSection />
      <ChangelogPreview />
      <Licensing />
      <DemoCTA />
      <FAQ />
      <FinalCTA />
      <Footer />
    </main>
  );
}
