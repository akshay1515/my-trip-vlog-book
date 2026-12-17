import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { tr } from '../data/tripData';
import type { Lang } from '../types/trip';

interface MoonPhaseSvgProps {
  illuminationPct: number;
  isWaxing: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showGlow?: boolean;
  pulseGlow?: boolean;
  lang?: Lang;
}

const SIZE_CLASSES: Record<NonNullable<MoonPhaseSvgProps['size']>, string> = {
  xs: 'w-4 h-4',
  sm: 'w-6 h-6',
  md: 'w-9 h-9',
  lg: 'w-12 h-12 sm:w-14 sm:h-14',
};

export function MoonPhaseSvg({
  illuminationPct,
  isWaxing,
  size = 'md',
  className = '',
  showGlow = true,
  pulseGlow = false,
  lang = 'en',
}: MoonPhaseSvgProps) {
  const glowId = useId();
  const prefersReducedMotion = useReducedMotion();
  const clampedPct = Math.max(0, Math.min(100, Math.round(illuminationPct)));
  const f = clampedPct / 100;
  const r = 24;
  const cx = 28;
  const cy = 28;

  const rx = Math.max(0.5, r * Math.abs(2 * f - 1));
  const topY = cy - r;
  const botY = cy + r;

  let litPath = '';
  if (f >= 0.99) {
    litPath = `M ${cx} ${topY} A ${r} ${r} 0 1 1 ${cx} ${botY} A ${r} ${r} 0 1 1 ${cx} ${topY} Z`;
  } else if (f <= 0.01) {
    litPath = '';
  } else if (isWaxing) {
    const innerSweep = f >= 0.5 ? 1 : 0;
    litPath = `M ${cx} ${topY} A ${r} ${r} 0 0 1 ${cx} ${botY} A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${topY} Z`;
  } else {
    const innerSweep = f >= 0.5 ? 0 : 1;
    litPath = `M ${cx} ${topY} A ${r} ${r} 0 0 0 ${cx} ${botY} A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${topY} Z`;
  }

  const showCraters = size === 'md' || size === 'lg';
  const shouldPulse = showGlow && pulseGlow && !prefersReducedMotion;

  const svgElement = (
    <svg
      viewBox="0 0 56 56"
      className={`relative ${SIZE_CLASSES[size]} shrink-0 ${shouldPulse ? '' : className}`.trim()}
      role="img"
      aria-label={tr(
        lang,
        `${clampedPct}% moon illumination`,
        `${clampedPct}% ચંદ્ર પ્રકાશ`,
        `${clampedPct}% चंद्र प्रकाश`,
      )}
    >
      {showGlow && (
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
        </defs>
      )}
      {showGlow && <circle cx={cx} cy={cy} r={27} fill={`url(#${glowId})`} />}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#152038"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth={size === 'xs' || size === 'sm' ? '1.6' : '1.1'}
      />
      {litPath && <path d={litPath} fill="#F9E5B4" />}
      {showCraters && f > 0.25 && (
        <g opacity={0.14} fill="#9A7D43">
          <circle cx={isWaxing ? 34 : 22} cy={22} r={3.2} />
          <circle cx={isWaxing ? 38 : 19} cy={31} r={2.3} />
          <circle cx={isWaxing ? 30 : 25} cy={35} r={2.6} />
        </g>
      )}
    </svg>
  );

  if (!shouldPulse) {
    return svgElement;
  }

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`.trim()}>
      {/* Wide silk lunar corona */}
      <motion.span
        aria-hidden="true"
        animate={{
          scale: [0.95, 1.5, 0.95],
          opacity: [0.26, 0.7, 0.26],
          x: [-1.2, 1.2, -1.2],
          y: [1.0, -2.0, 1.0],
        }}
        transition={{ duration: 6.0, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -inset-2 rounded-full bg-[#FDE68A]/38 blur-[9px] will-change-transform"
      />
      {/* Seamless closed-loop outer lunar halo */}
      <motion.span
        aria-hidden="true"
        animate={{
          scale: [0.95, 1.42, 0.95],
          opacity: [0.16, 0.48, 0.16],
        }}
        transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -inset-0.5 rounded-full border border-[#FDE68A]/45 will-change-transform"
      />
      {/* Micro lunar stardust motes */}
      <motion.span
        aria-hidden="true"
        animate={{
          x: [-2, 3.5, -1, -2],
          y: [1, -3.5, -1, 1],
          opacity: [0.2, 0.85, 0.3, 0.2],
          scale: [0.8, 1.2, 0.9, 0.8],
        }}
        transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none -top-0.5 -right-0.5 absolute w-1 h-1 rounded-full bg-[#FDE68A] shadow-[0_0_5px_#FDE68A] will-change-transform"
      />
      <motion.span
        aria-hidden="true"
        animate={{
          x: [1.5, -3, 0.5, 1.5],
          y: [-1, 3, 0.5, -1],
          opacity: [0.15, 0.72, 0.25, 0.15],
        }}
        transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut', delay: 1.3 }}
        className="pointer-events-none -bottom-0.5 -left-0.5 absolute w-[3px] h-[3px] rounded-full bg-[#E0E7FF] shadow-[0_0_4px_#E0E7FF] will-change-transform"
      />
      <motion.span
        aria-hidden="true"
        animate={{
          x: [0, -2.5, 1, 0],
          y: [1.5, -2.5, -1, 1.5],
          opacity: [0.1, 0.65, 0.2, 0.1],
        }}
        transition={{ duration: 7.0, repeat: Infinity, ease: 'easeInOut', delay: 2.2 }}
        className="pointer-events-none -top-1 left-1 absolute w-[2.5px] h-[2.5px] rounded-full bg-[#FDE68A] shadow-[0_0_4px_#FDE68A] will-change-transform"
      />
      {/* Gentle buoyancy on the moon disc */}
      <motion.span
        animate={{
          y: [0, -1.8, -0.5, 0],
          x: [0, 0.6, -0.5, 0],
        }}
        transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
        className="relative inline-flex items-center justify-center will-change-transform"
      >
        {svgElement}
      </motion.span>
    </span>
  );
}
