'use client';

export default function HeroBackground() {
  return (
    <>
      {/* Deep base glow */}
      <div className="absolute inset-0 bg-hero-glow" />

      {/* Static mesh orbs — no JS animation, pure CSS where needed */}
      <div className="absolute top-[10%] left-[15%] w-[500px] h-[500px] rounded-full bg-brand-600/6 blur-[120px]" />
      <div className="absolute bottom-[15%] right-[10%] w-[400px] h-[400px] rounded-full bg-accent-cyan/5 blur-[100px]" />
      <div className="absolute top-[40%] left-[50%] w-[300px] h-[300px] rounded-full bg-brand-300/4 blur-[90px]" />

      {/* Single faint elliptical ring — static SVG, no rotation */}
      <div className="absolute top-[8%] left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[500px] pointer-events-none overflow-hidden opacity-20">
        <svg className="w-full h-full max-w-full" viewBox="0 0 800 500" fill="none" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="heroRing1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <ellipse cx="400" cy="250" rx="380" ry="220" stroke="url(#heroRing1)" strokeWidth="1" />
        </svg>
      </div>

      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
        }}
      />

      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 50%, transparent 0%, transparent 40%, rgba(2,10,9,0.6) 100%)',
        }}
      />
    </>
  );
}
