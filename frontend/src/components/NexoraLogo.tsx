import React from 'react';

interface NexoraIconProps {
  className?: string;
  size?: number;
}

/**
 * Standalone NEXORA Brand Emblem / Icon
 * A vibrant circular ring with a cyan/azure gradient and a sharp neon-emerald compass/pointer needle
 * angled up-right (45°), matching the official SIH26002 reference design.
 * 
 * NOTE: The icon contains NO text inside.
 */
export function NexoraIcon({ className = 'w-9 h-9', size = 36 }: NexoraIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block flex-shrink-0 transition-transform ${className}`}
      aria-label="NEXORA Emblem"
    >
      <defs>
        {/* Outer Ring Cyan-to-Blue Gradient */}
        <linearGradient id="nexoraRingGrad" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00E5FF" />
          <stop offset="45%" stopColor="#00A3FF" />
          <stop offset="100%" stopColor="#0052D4" />
        </linearGradient>

        {/* Glow Shadow Filter */}
        <filter id="nexoraGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>

        {/* Needle Gradient — Vibrant Neon Emerald */}
        <linearGradient id="nexoraNeedleGrad" x1="25" y1="75" x2="75" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00E676" />
          <stop offset="60%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>

        {/* Inner shadow/accent */}
        <linearGradient id="nexoraNeedleShade" x1="50" y1="50" x2="25" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00B0FF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#00E676" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Dark background circle for high contrast */}
      <circle cx="50" cy="50" r="46" fill="#07111F" />

      {/* Glowing Outer Track Ring */}
      <circle
        cx="50"
        cy="50"
        r="40"
        stroke="url(#nexoraRingGrad)"
        strokeWidth="9"
        strokeLinecap="round"
        filter="url(#nexoraGlow)"
      />

      {/* Inner Accent Ring */}
      <circle
        cx="50"
        cy="50"
        r="32"
        stroke="#00E5FF"
        strokeWidth="1.5"
        strokeOpacity="0.35"
        strokeDasharray="4 3"
      />

      {/* Dynamic Navigation / Compass Needle Arrow (Pointing NE 45°) */}
      <g filter="url(#nexoraGlow)">
        {/* Main arrowhead body */}
        <polygon
          points="50,16 78,50 56,46 50,50"
          fill="url(#nexoraNeedleGrad)"
        />
        {/* Left wing of needle pointing from center-bottom to center */}
        <polygon
          points="50,16 50,50 44,46 22,50"
          fill="#00E676"
        />
        {/* Dynamic lower tail / compass tail */}
        <polygon
          points="50,50 44,46 26,74 50,58"
          fill="url(#nexoraNeedleShade)"
        />
        <polygon
          points="50,50 56,46 74,74 50,58"
          fill="#00B0FF"
        />
        {/* Center pivot point */}
        <circle cx="50" cy="48" r="4" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

interface NexoraLogoProps {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
  size?: number;
  showTagline?: boolean;
  taglineClassName?: string;
}

/**
 * Standard NEXORA Brand Lockup: [ICON] + NEXORA (separate typography, zero collision)
 */
export function NexoraLogo({
  className = 'flex items-center gap-3',
  iconClassName = 'w-9 h-9',
  textClassName = 'text-xl font-black tracking-widest text-white leading-none',
  size = 36,
  showTagline = true,
  taglineClassName = 'text-[9px] font-mono text-emerald-400 tracking-widest uppercase font-semibold leading-tight mt-1',
}: NexoraLogoProps) {
  return (
    <div className={className}>
      <NexoraIcon className={iconClassName} size={size} />
      <div className="flex flex-col justify-center min-w-0">
        <span className={textClassName}>NEXORA</span>
        {showTagline && (
          <span className={taglineClassName}>NER LOGISTICS INTELLIGENCE</span>
        )}
      </div>
    </div>
  );
}

/**
 * Hero Wordmark where the letter 'O' in NEXORA is the custom compass emblem
 */
export function NexoraHeroWordmark({ className = 'text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black text-white' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center tracking-tight font-black select-none ${className}`}>
      <span className="text-white">NEX</span>
      <span className="inline-flex items-center justify-center mx-1 sm:mx-1.5 align-middle">
        <span className="w-[0.88em] h-[0.88em] inline-block">
          <NexoraIcon className="w-full h-full transform scale-110" />
        </span>
      </span>
      <span className="text-white">RA</span>
    </div>
  );
}

export default NexoraLogo;