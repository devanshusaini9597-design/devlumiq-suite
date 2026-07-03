"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Shield, Sparkles } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function PrivacyPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      <section className="relative min-h-[40vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Shield className="w-4 h-4 text-accent-emerald" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Legal
            </span>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">Privacy Policy</span>
          </motion.h1>
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="text-base sm:text-lg text-white/50"
          >
            Last updated: May 27, 2026
          </motion.p>
        </div>
      </section>

      <section className="py-12 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="glass-card rounded-2xl p-6 sm:p-8 space-y-8"
          >
            <div>
              <h2 className="text-lg font-bold text-white mb-3">1. Information We Collect</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                When you purchase a DevLumiq Suite license or contact us, we collect your email address,
                name, and billing information. For demo accounts, we store email and a hashed password.
                We do not collect or store candidate or employee data from your deployed instances —
                that data lives entirely in your own PostgreSQL database.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">2. How We Use Your Information</h2>
              <ul className="space-y-2 text-sm text-white/50 leading-relaxed list-disc pl-5">
                <li>To deliver license files and setup instructions after purchase</li>
                <li>To send security updates and new version notifications</li>
                <li>To respond to support requests via email</li>
                <li>To process payments through our marketplace partners (Stripe, Paddle, etc.)</li>
              </ul>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">3. Data Storage & Security</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                License purchase data is stored in encrypted form with our payment provider.
                We do not maintain a separate customer database. Demo environment data ( Neon PostgreSQL )
                is wiped periodically and should never be used for production or sensitive information.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">4. Cookies & Tracking</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                The marketing website uses no third-party tracking cookies. We use minimal
                first-party session cookies only for demo authentication. No analytics scripts
                from Google, Facebook, or similar services are embedded.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">5. Your Rights</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                You may request deletion of your contact information at any time by emailing
                devanshusaini72@gmail.com. We will process the request within 30 days.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">6. Contact</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                For privacy-related questions, email us at{" "}
                <a href="mailto:devanshusaini72@gmail.com" className="text-brand-300 hover:text-brand-200 transition-colors">
                  devanshusaini72@gmail.com
                </a>{" "}
                or use the contact form.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
