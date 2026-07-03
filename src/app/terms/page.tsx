"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Scale, Sparkles } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function TermsPage() {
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
            <Scale className="w-4 h-4 text-accent-amber" />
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
            <span className="text-white">Terms of Service</span>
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
              <h2 className="text-lg font-bold text-white mb-3">1. License Grant</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                Upon purchase, DevLumiq Suite grants you a non-exclusive, non-transferable license to use
                the source code according to the tier purchased (Regular or Extended). The source code
                is provided "as is" for modification and deployment within the terms of your license.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">2. Permitted Use</h2>
              <ul className="space-y-2 text-sm text-white/50 leading-relaxed list-disc pl-5">
                <li>Modify the code to suit your business needs</li>
                <li>Deploy on unlimited servers for your single end product</li>
                <li>Create backup copies for archival purposes</li>
                <li>Distribute the compiled application to end users (Extended license only)</li>
              </ul>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">3. Prohibited Use</h2>
              <ul className="space-y-2 text-sm text-white/50 leading-relaxed list-disc pl-5">
                <li>Resell, redistribute, or share the raw source code publicly</li>
                <li>Use the source code in a competing template or boilerplate product</li>
                <li>Remove license headers or attribution from core files</li>
                <li>Charge end-users for access under the Regular license</li>
              </ul>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">4. Demo Environments</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                Demo environments are provided for evaluation only. Data may be wiped without notice.
                Do not enter real personal information into demo accounts. Demo uptime is best-effort
                and not covered by any SLA.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">5. Updates & Support</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                Updates are provided for the current major version line.
                Support is provided for all customers. Priority email support
                is available for Extended license holders. We do not guarantee resolution timelines.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">6. Limitation of Liability</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                DevLumiq Suite shall not be liable for any damages arising from the use or inability to use
                the software, including but not limited to loss of data, business interruption, or
                deployment failures. You assume full responsibility for testing and securing your own
                deployment.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">7. Governing Law</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                These terms are governed by the laws of India. Any disputes shall be resolved in the
                courts of Bangalore, Karnataka.
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">8. Contact</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                For legal inquiries, email{" "}
                <a href="mailto:devanshusaini72@gmail.com" className="text-brand-300 hover:text-brand-200 transition-colors">
                  devanshusaini72@gmail.com
                </a>
                .
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
