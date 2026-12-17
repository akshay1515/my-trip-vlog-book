import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { t, tr } from '../../data/tripData';
import {
  BADGE_STARDUST_PARTICLES,
  HALO_ORBIT_PARTICLES,
} from '../../domain/weather/atmosphereTheme';
import type { Lang } from '../../types/trip';
import { MoonPhaseSvg } from '../MoonPhaseSvg';

interface WhiteRannMoonBadgeProps {
  lang: Lang;
  illuminationPct: number;
  isWaxing: boolean;
  moonPhaseLabel: { en: string; gu: string; hi?: string };
  particlesEnabled: boolean;
  prefersReducedMotion: boolean | null;
  onOpenCelestial: () => void;
}

export function WhiteRannMoonBadge({
  lang,
  illuminationPct,
  isWaxing,
  moonPhaseLabel,
  particlesEnabled,
  prefersReducedMotion,
  onOpenCelestial,
}: WhiteRannMoonBadgeProps) {
  return (
    <div className="relative inline-block">
      {!prefersReducedMotion && (
        <>
          <motion.span
            aria-hidden="true"
            animate={{
              opacity: [0.3, 0.72, 0.3],
              scale: [0.95, 1.11, 0.95],
              x: [-4, 4, -4],
              y: [2.5, -4, 2.5],
            }}
            transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none -inset-x-6 -inset-y-3.5 absolute rounded-full blur-xl will-change-transform"
            style={{
              background:
                'radial-gradient(ellipse at 20% 50%, rgba(253, 230, 138, 0.36), rgba(165, 180, 252, 0.22) 56%, transparent 100%)',
            }}
          />

          <motion.span
            aria-hidden="true"
            animate={{
              scale: [0.98, 1.065, 0.98],
              opacity: [0.14, 0.45, 0.14],
              y: [1.5, -2.5, 1.5],
            }}
            transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none -inset-1.5 absolute rounded-full border border-amber-200/25 will-change-transform"
          />

          <AnimatePresence>
            {particlesEnabled && (
              <motion.span
                key="badge-orbit-particles"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0"
              >
                {HALO_ORBIT_PARTICLES.map((pt, idx) => (
                  <motion.span
                    key={idx}
                    className="absolute rounded-full will-change-transform"
                    style={{
                      left: pt.left,
                      top: pt.top,
                      width: pt.size,
                      height: pt.size,
                      backgroundColor: pt.color,
                      boxShadow: `0 0 6px ${pt.color}`,
                    }}
                    animate={{
                      x: [0, pt.dx * 0.65, pt.dx, -pt.dx * 0.35, 0],
                      y: [0, pt.dy * 0.55, pt.dy, pt.dy * 0.4, 0],
                      scale: [0.75, 1.28, 0.95, 1.1, 0.75],
                      opacity: [0.05, pt.peak, pt.peak * 0.7, 0.15, 0.05],
                    }}
                    transition={{
                      duration: pt.duration,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: pt.delay,
                    }}
                  />
                ))}
              </motion.span>
            )}
          </AnimatePresence>
        </>
      )}

      <motion.button
        type="button"
        onClick={onOpenCelestial}
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: [0, -3.2, -1.0, -2.6, 0],
                x: [0, 1.1, 0, -1.1, 0],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : { duration: 7.2, repeat: Infinity, ease: 'easeInOut' }
        }
        className="relative inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.09] backdrop-blur-xs border border-indigo-200/35 hover:bg-white/[0.15] hover:border-amber-200/60 text-left transition-colors cursor-pointer group will-change-transform shadow-[0_0_20px_rgba(253,230,138,0.12)]"
      >
        {!prefersReducedMotion && (
          <>
            <motion.span
              aria-hidden="true"
              animate={{
                opacity: [0.28, 0.66, 0.28],
                scale: [0.96, 1.08, 0.96],
                x: [-2.5, 3, -2.5],
                y: [2, -2.5, 2],
              }}
              transition={{ duration: 6.0, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none -inset-2.5 absolute rounded-full blur-lg will-change-transform"
              style={{
                background:
                  'radial-gradient(ellipse at 20% 50%, rgba(253, 230, 138, 0.36), rgba(165, 180, 252, 0.20) 58%, transparent 100%)',
              }}
            />

            <motion.span
              aria-hidden="true"
              animate={{
                scale: [0.99, 1.045, 0.99],
                opacity: [0.2, 0.52, 0.2],
              }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-0.5 rounded-full border border-indigo-200/45 will-change-transform"
            />

            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
            >
              <motion.span
                animate={{ x: ['-120%', '140%'], opacity: [0, 0.36, 0] }}
                transition={{
                  duration: 7.0,
                  repeat: Infinity,
                  repeatDelay: 1.8,
                  ease: 'easeInOut',
                }}
                className="absolute inset-y-0 w-1/2"
                style={{
                  background:
                    'linear-gradient(105deg, transparent 0%, rgba(253, 230, 138, 0.22) 50%, transparent 100%)',
                }}
              />

              <AnimatePresence>
                {particlesEnabled && (
                  <motion.span
                    key="badge-inner-particles"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0"
                  >
                    {BADGE_STARDUST_PARTICLES.map((pt, idx) => (
                      <motion.span
                        key={idx}
                        className="absolute rounded-full will-change-transform"
                        style={{
                          left: pt.left,
                          top: pt.top,
                          width: pt.size,
                          height: pt.size,
                          backgroundColor: pt.color,
                          boxShadow: `0 0 5px ${pt.color}`,
                        }}
                        animate={{
                          x: [0, pt.dx * 0.6, pt.dx, 0],
                          y: [0, pt.dy * 0.7, pt.dy, 0],
                          scale: [0.7, 1.25, 0.9, 0.7],
                          opacity: [0.05, pt.peak, pt.peak * 0.6, 0.05],
                        }}
                        transition={{
                          duration: pt.duration,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: pt.delay,
                        }}
                      />
                    ))}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          </>
        )}
        <MoonPhaseSvg
          illuminationPct={illuminationPct}
          isWaxing={isWaxing}
          size="sm"
          pulseGlow
          lang={lang}
        />
        <span className="relative inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-indigo-100">
            <Sparkles className="w-3 h-3 text-amber-200 shrink-0" aria-hidden="true" />
            <span>
              {tr(
                lang,
                'Day 4 · White Rann Stargazing',
                'દિવસ ૪ · સફેદ રણ સ્ટારગેઝિંગ',
                'दिन 4 · सफ़ेद रण स्टारगेज़िंग',
              )}
            </span>
          </span>
          <span className="text-white/35" aria-hidden="true">·</span>
          <span className="font-mono-num tabular-nums text-[#FDE68A] font-semibold">
            {illuminationPct}%{' '}
            <span className="font-sans font-normal text-white/80">
              {t(moonPhaseLabel, lang)}
            </span>
          </span>
          <span className="text-white/35 hidden sm:inline" aria-hidden="true">·</span>
          <span className="font-mono-num text-[11px] text-white/70 group-hover:text-amber-200 transition-colors">
            {tr(lang, 'Dec 22 →', '૨૨ ડિસે →', '22 दिसं →')}
          </span>
        </span>
      </motion.button>
    </div>
  );
}
