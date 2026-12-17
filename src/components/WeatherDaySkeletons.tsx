import { motion, useReducedMotion } from 'motion/react';

interface ShimmerBarProps {
  className: string;
  delay?: number;
}

function ShimmerBar({ className, delay = 0 }: ShimmerBarProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-white/[0.11] ${className}`}
    >
      {!prefersReducedMotion && (
        <>
          <motion.div
            animate={{ opacity: [0.4, 0.82, 0.4] }}
            transition={{
              duration: 1.15,
              repeat: Infinity,
              ease: 'easeInOut',
              delay,
            }}
            className="absolute inset-0 bg-white/[0.06]"
          />
          <motion.div
            animate={{ x: ['-120%', '140%'] }}
            transition={{
              duration: 1.05,
              repeat: Infinity,
              ease: [0.4, 0, 0.2, 1],
              delay,
            }}
            className="absolute inset-y-0 -inset-x-6 will-change-transform"
            style={{
              background:
                'linear-gradient(100deg, transparent 15%, rgba(255, 255, 255, 0.24) 50%, transparent 85%)',
            }}
          />
        </>
      )}
    </div>
  );
}

export function WeatherDayHeroSkeleton() {
  return (
    <div
      data-weather-day-loading="true"
      aria-busy="true"
      aria-live="polite"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center py-1"
    >
      {/* Left 5 Cols: Glowing Orb & Temperature Skeleton */}
      <div className="lg:col-span-5 flex items-center gap-5 sm:gap-6">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
          <div className="absolute inset-1 rounded-full bg-white/10 blur-lg" aria-hidden="true" />
          <ShimmerBar className="w-16 h-16 sm:w-20 sm:h-20 rounded-full ring-1 ring-white/15" />
        </div>

        <div className="min-w-0 space-y-2.5 flex-1">
          <div className="flex items-baseline gap-3">
            <ShimmerBar className="h-[48px] sm:h-[54px] w-24 rounded-xl" delay={0.04} />
            <ShimmerBar className="h-3.5 w-16 rounded-md" delay={0.08} />
          </div>
          <ShimmerBar className="h-4 w-44 max-w-full rounded-md" delay={0.12} />
          <ShimmerBar className="h-3 w-28 rounded-md" delay={0.16} />
        </div>
      </div>

      {/* Right 7 Cols: 3 Essential Metrics + Advisory + Moonphase Skeleton */}
      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-3 gap-4 pb-4 border-b border-white/12">
          {[0, 1, 2].map((col) => (
            <div key={col} className="space-y-2">
              <ShimmerBar className="h-3 w-16 rounded-md" delay={col * 0.05} />
              <ShimmerBar className="h-6 w-20 rounded-md" delay={col * 0.05 + 0.06} />
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <ShimmerBar className="h-3.5 w-full rounded-md" delay={0.08} />
            <ShimmerBar className="h-3.5 w-4/5 rounded-md" delay={0.14} />
          </div>
          <ShimmerBar className="h-8 w-72 max-w-full rounded-full" delay={0.18} />
        </div>
      </div>
    </div>
  );
}

export function CelestialDaySkeleton() {
  return (
    <div
      data-celestial-day-loading="true"
      aria-busy="true"
      aria-live="polite"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-5 border-t border-white/12 items-start"
    >
      {/* Left 7 Cols: Viewpoint + 3 Solar Timings + Note */}
      <div className="lg:col-span-7 space-y-4">
        <ShimmerBar className="h-5 w-48 rounded-md" />

        <div className="grid grid-cols-3 gap-4 pb-4 border-b border-white/10">
          {[0, 1, 2].map((col) => (
            <div key={col} className="space-y-2">
              <ShimmerBar className="h-3 w-16 rounded-md" delay={col * 0.05} />
              <ShimmerBar className="h-6 w-24 rounded-md" delay={col * 0.05 + 0.06} />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <ShimmerBar className="h-4 w-72 max-w-full rounded-md" delay={0.1} />
          <ShimmerBar className="h-4 w-24 rounded-md" delay={0.15} />
        </div>
      </div>

      {/* Right 5 Cols: Lunar Disc + Verdict */}
      <div className="lg:col-span-5 lg:pl-6 lg:border-l lg:border-white/12 space-y-3">
        <div className="flex items-center gap-4">
          <ShimmerBar className="w-16 h-16 rounded-full shrink-0 ring-1 ring-white/15" delay={0.05} />
          <div className="space-y-2 flex-1">
            <ShimmerBar className="h-3.5 w-28 rounded-md" delay={0.08} />
            <ShimmerBar className="h-6 w-32 rounded-md" delay={0.12} />
            <ShimmerBar className="h-3 w-40 rounded-md" delay={0.16} />
          </div>
        </div>
        <div className="pt-3 border-t border-white/10 space-y-1.5">
          <ShimmerBar className="h-3.5 w-full rounded-md" delay={0.12} />
          <ShimmerBar className="h-3.5 w-3/4 rounded-md" delay={0.16} />
        </div>
      </div>
    </div>
  );
}
