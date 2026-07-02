"use client";

export default function WaveDivider({ flip = false, className = "" }: { flip?: boolean; className?: string }) {
  return (
    <div className={`wave-divider ${className}`} style={flip ? { transform: "rotate(180deg)", top: 0, bottom: "auto" } : {}}>
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(13,148,136,0.08)" />
            <stop offset="50%" stopColor="rgba(34,211,238,0.05)" />
            <stop offset="100%" stopColor="rgba(13,148,136,0.08)" />
          </linearGradient>
        </defs>
        <path
          d="M0,60 C240,120 480,0 720,60 C960,120 1200,0 1440,60 L1440,120 L0,120 Z"
          fill="url(#waveGrad)"
        />
        <path
          d="M0,80 C360,20 720,100 1080,40 C1260,10 1380,50 1440,60 L1440,120 L0,120 Z"
          fill="rgba(13,148,136,0.03)"
        />
      </svg>
    </div>
  );
}
