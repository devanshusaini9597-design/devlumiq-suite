"use client";

import { motion } from "framer-motion";

export default function AbstractBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Large abstract curve 1 */}
      <motion.svg
        className="absolute -top-[10%] -right-[10%] w-[70vw] h-[70vw] opacity-[0.07]"
        viewBox="0 0 600 600"
        initial={{ opacity: 0, rotate: -10 }}
        animate={{ opacity: 1, rotate: 0 }}
        transition={{ duration: 2, ease: "easeOut" }}
      >
        <defs>
          <linearGradient id="curve1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <motion.path
          d="M100,300 Q150,100 300,150 T500,250 T300,450 T100,300"
          fill="none"
          stroke="url(#curve1)"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 3, ease: "easeInOut" }}
        />
        <motion.path
          d="M120,320 Q170,120 320,170 T520,270 T320,470 T120,320"
          fill="none"
          stroke="url(#curve1)"
          strokeWidth="0.8"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 3.5, ease: "easeInOut", delay: 0.3 }}
        />
      </motion.svg>

      {/* Large abstract curve 2 */}
      <motion.svg
        className="absolute -bottom-[15%] -left-[15%] w-[80vw] h-[80vw] opacity-[0.06]"
        viewBox="0 0 600 600"
        initial={{ opacity: 0, rotate: 10 }}
        animate={{ opacity: 1, rotate: 0 }}
        transition={{ duration: 2.5, ease: "easeOut" }}
      >
        <defs>
          <linearGradient id="curve2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <motion.path
          d="M500,100 Q350,200 400,350 T200,500 T100,200 T500,100"
          fill="none"
          stroke="url(#curve2)"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 3, ease: "easeInOut", delay: 0.5 }}
        />
        <motion.path
          d="M480,120 Q330,220 380,370 T180,520 T80,220 T480,120"
          fill="none"
          stroke="url(#curve2)"
          strokeWidth="0.8"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 3.5, ease: "easeInOut", delay: 0.8 }}
        />
      </motion.svg>

      {/* Floating geometric shapes */}
      <motion.div
        className="absolute top-[20%] left-[8%] w-2 h-2 rounded-full bg-accent-cyan/30"
        animate={{ y: [-15, 15, -15], opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-[60%] right-[12%] w-1.5 h-1.5 rounded-full bg-brand-400/30"
        animate={{ y: [10, -10, 10], opacity: [0.2, 0.6, 0.2] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      />
      <motion.div
        className="absolute bottom-[25%] left-[25%] w-1 h-1 rounded-full bg-accent-emerald/30"
        animate={{ y: [-8, 8, -8], opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />
      <motion.div
        className="absolute top-[40%] right-[30%] w-2.5 h-2.5 rounded-full bg-accent-amber/20"
        animate={{ y: [12, -12, 12], opacity: [0.15, 0.4, 0.15] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
      />

      {/* Subtle grid dots */}
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}
