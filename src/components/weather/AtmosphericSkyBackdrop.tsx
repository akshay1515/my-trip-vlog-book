import { AnimatePresence, motion } from 'motion/react';
import {
  ATMOSPHERE_PHASES,
  ATMOSPHERE_THEMES,
  NIGHT_FLOATING_STAR_PARTICLES,
  SKY_DRIFT_PARTICLES,
  SPARKLE_STARS,
  STAR_COORDS,
  type AtmospherePhase,
  type AtmosphereTheme,
} from '../../domain/weather/atmosphereTheme';

interface AtmosphericSkyBackdropProps {
  atmosphere: AtmospherePhase;
  theme: AtmosphereTheme;
  particlesEnabled: boolean;
  prefersReducedMotion: boolean | null;
}

export function AtmosphericSkyBackdrop({
  atmosphere,
  theme,
  particlesEnabled,
  prefersReducedMotion,
}: AtmosphericSkyBackdropProps) {
  return (
    <>
      {/* Four Mounted Atmospheric Sky Layers for Smooth 1.4s Dawn / Day / Dusk / Night Crossfading */}
      {ATMOSPHERE_PHASES.map((phase) => {
        const pTheme = ATMOSPHERE_THEMES[phase];
        const isCurrent = atmosphere === phase;
        return (
          <motion.div
            key={phase}
            aria-hidden="true"
            initial={false}
            animate={{ opacity: isCurrent ? 1 : 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at ${pTheme.glowPosition}, ${pTheme.glowColor} 0%, transparent 55%), ${pTheme.skyGradient}`,
            }}
          />
        );
      })}

      {/* Independent Smooth Dawn & Dusk Horizon Bloom Crossfade Layers */}
      <motion.div
        data-weather-horizon-glow={atmosphere === 'dawn' ? 'dawn' : 'idle'}
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: atmosphere === 'dawn' ? 0.96 : 0,
          y: atmosphere === 'dawn' ? -6 : 16,
          scale: atmosphere === 'dawn' ? 1.04 : 0.96,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-x-0 bottom-8 h-52 will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 74% 86%, rgba(254, 215, 170, 0.42) 0%, rgba(251, 146, 60, 0.26) 42%, transparent 78%)',
        }}
      />

      <motion.div
        data-weather-horizon-glow={atmosphere === 'evening' ? 'evening' : 'idle'}
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: atmosphere === 'evening' ? 0.96 : 0,
          y: atmosphere === 'evening' ? 4 : 18,
          scale: atmosphere === 'evening' ? 1.04 : 0.96,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-x-0 bottom-8 h-52 will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 26% 86%, rgba(251, 146, 60, 0.44) 0%, rgba(225, 29, 72, 0.20) 46%, transparent 78%)',
        }}
      />

      {/* Atmospheric Floating Halo, Shimmer & Phase-Transition Sweep across Sky Shifts */}
      {!prefersReducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            animate={{
              scale: [0.96, 1.07, 0.96],
              opacity: [0.45, 0.82, 0.45],
              x: [-6, 8, -6],
              y: [4, -7, 4],
            }}
            transition={{
              duration: 9.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute -inset-6 will-change-transform"
            style={{
              background: `radial-gradient(circle at ${theme.glowPosition}, ${theme.glowColor} 0%, transparent 52%)`,
            }}
          />

          <motion.div
            aria-hidden="true"
            animate={{
              x: ['-3%', '4%', '-3%'],
              y: ['-2%', '2%', '-2%'],
              opacity: [0.35, 0.62, 0.35],
              scale: [1, 1.04, 1],
            }}
            transition={{
              duration: 14,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute -inset-8 will-change-transform"
            style={{ background: theme.shimmerGradient }}
          />

          <AnimatePresence mode="sync">
            <motion.div
              key={`shimmer-shift-${atmosphere}`}
              aria-hidden="true"
              initial={{ opacity: 0, x: '-22%' }}
              animate={{ opacity: [0, 0.28, 0], x: '22%' }}
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 -inset-x-12"
              style={{
                background:
                  atmosphere === 'dawn' || atmosphere === 'evening'
                    ? 'linear-gradient(108deg, transparent 15%, rgba(253, 224, 71, 0.18) 50%, transparent 85%)'
                    : 'linear-gradient(108deg, transparent 20%, rgba(255,255,255,0.12) 50%, transparent 80%)',
              }}
            />
          </AnimatePresence>
        </>
      )}

      {/* Smooth Toggleable Atmospheric Particle Drift + Night Floating Star Particles */}
      <AnimatePresence>
        {particlesEnabled && !prefersReducedMotion && (
          <motion.div
            key="weather-sky-particles"
            data-weather-particles-layer="true"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {SKY_DRIFT_PARTICLES.map((pt, idx) => {
              const fill = idx % 2 === 0 ? theme.particlePrimary : theme.particleSecondary;
              const driftX = atmosphere === 'night' ? pt.dx * 0.52 : pt.dx;
              const driftY = atmosphere === 'dawn' ? pt.dy * 1.15 : pt.dy;
              const peakOpacity =
                atmosphere === 'night' ? 0.48 : atmosphere === 'evening' ? 0.38 : 0.3;
              return (
                <motion.span
                  key={idx}
                  className="absolute rounded-full will-change-transform"
                  style={{
                    left: pt.left,
                    top: pt.top,
                    width: pt.size,
                    height: pt.size,
                    backgroundColor: fill,
                    boxShadow: `0 0 6px ${fill}`,
                  }}
                  animate={{
                    x: [0, driftX * 0.55, driftX, driftX * 0.4, 0],
                    y: [0, driftY * 0.65, driftY, driftY * 0.35, 0],
                    scale: [0.8, 1.25, 0.95, 1.1, 0.8],
                    opacity: [0.06, peakOpacity, peakOpacity * 0.75, 0.14, 0.06],
                  }}
                  transition={{
                    duration: pt.duration,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: pt.delay,
                  }}
                />
              );
            })}

            <motion.div
              data-weather-night-star-particles="true"
              initial={false}
              animate={{
                opacity:
                  atmosphere === 'night'
                    ? 1
                    : atmosphere === 'evening' || atmosphere === 'dawn'
                      ? 0.42
                      : 0,
              }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {NIGHT_FLOATING_STAR_PARTICLES.map((sp, idx) => (
                <motion.span
                  key={`night-float-star-${idx}`}
                  className="absolute flex items-center justify-center will-change-transform"
                  style={{
                    left: sp.left,
                    top: sp.top,
                    width: sp.size,
                    height: sp.size,
                  }}
                  animate={{
                    x: [0, sp.dx * 0.5, sp.dx, sp.dx * 0.35, 0],
                    y: [0, sp.dy * 0.55, sp.dy, sp.dy * 0.3, 0],
                    rotate: sp.kind === 'star' ? [0, 32, 0, -24, 0] : 0,
                    scale: [0.75, 1.28, 0.92, 1.15, 0.75],
                    opacity: [0.18, 0.92, 0.58, 0.85, 0.18],
                  }}
                  transition={{
                    duration: sp.duration,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: sp.delay,
                  }}
                >
                  {sp.kind === 'star' ? (
                    <svg
                      viewBox="0 0 16 16"
                      className="w-full h-full"
                      style={{ filter: `drop-shadow(0 0 4px ${sp.color})` }}
                    >
                      <path
                        d="M8 0 Q8 8 16 8 Q8 8 8 16 Q8 8 0 8 Q8 8 8 0 Z"
                        fill={sp.color}
                      />
                    </svg>
                  ) : (
                    <span
                      className="block w-1/2 h-1/2 rounded-full"
                      style={{
                        backgroundColor: sp.color,
                        boxShadow: `0 0 7px ${sp.color}`,
                      }}
                    />
                  )}
                </motion.span>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rich Starry Night & Twilight Sky Background */}
      <motion.svg
        data-weather-starfield="true"
        aria-hidden="true"
        viewBox="0 0 100 52"
        preserveAspectRatio="none"
        initial={false}
        animate={{
          opacity:
            atmosphere === 'night'
              ? 0.96
              : atmosphere === 'evening'
                ? 0.48
                : atmosphere === 'dawn'
                  ? 0.42
                  : 0,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.0, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-64 sm:h-72"
      >
        {STAR_COORDS.map((st, idx) =>
          prefersReducedMotion ? (
            <circle
              key={`star-${idx}`}
              cx={st.x}
              cy={st.y}
              r={st.r}
              fill={st.color}
              opacity={0.85}
            />
          ) : (
            <motion.circle
              key={`star-${idx}`}
              cx={st.x}
              cy={st.y}
              r={st.r}
              fill={st.color}
              animate={{ opacity: [0.28, 0.98, 0.32] }}
              transition={{
                duration: 2.8 + (idx % 5) * 0.65,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: (idx * 0.21) % 3.2,
              }}
            />
          ),
        )}

        {SPARKLE_STARS.map((sp, idx) => {
          const d = `M ${sp.x} ${sp.y - sp.size} Q ${sp.x} ${sp.y} ${sp.x + sp.size} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y + sp.size} Q ${sp.x} ${sp.y} ${sp.x - sp.size} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y - sp.size} Z`;
          return prefersReducedMotion ? (
            <path key={`sparkle-${idx}`} d={d} fill={sp.color} opacity={0.9} />
          ) : (
            <motion.g
              key={`sparkle-${idx}`}
              style={{ transformOrigin: `${sp.x}px ${sp.y}px` }}
              animate={{ opacity: [0.45, 1, 0.45], scale: [0.82, 1.18, 0.82] }}
              transition={{
                duration: sp.duration,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: sp.delay,
              }}
            >
              <circle cx={sp.x} cy={sp.y} r={sp.size * 0.9} fill={sp.color} opacity={0.18} />
              <path d={d} fill={sp.color} />
            </motion.g>
          );
        })}

        {!prefersReducedMotion && atmosphere === 'night' && (
          <motion.line
            x1="72"
            y1="6"
            x2="82"
            y2="12"
            stroke="#E0F2FE"
            strokeWidth="0.24"
            strokeLinecap="round"
            initial={{ opacity: 0, x: -6, y: -3 }}
            animate={{
              opacity: [0, 0.85, 0],
              x: [-6, 12],
              y: [-3, 7],
            }}
            transition={{
              duration: 1.15,
              repeat: Infinity,
              repeatDelay: 7.5,
              ease: 'easeOut',
            }}
          />
        )}
      </motion.svg>

      {/* Layered Kutch Desert & Coastal Ridge Silhouette at Bottom */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-48 sm:h-56 opacity-90"
      >
        <motion.path
          d="M0,130 C180,95 340,148 540,115 C740,82 940,136 1200,98 L1200,220 L0,220 Z"
          initial={false}
          animate={{ fill: theme.ridgeBack }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
          }
          opacity="0.62"
        />
        <motion.path
          d="M0,160 C230,130 420,178 680,142 C900,112 1060,158 1200,138 L1200,220 L0,220 Z"
          initial={false}
          animate={{ fill: theme.ridgeFront }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
          }
          opacity="0.88"
        />
      </svg>

      {/* Subtle legibility gradient at very top & bottom */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
          atmosphere === 'night'
            ? 'from-black/20 via-transparent to-black/35'
            : 'from-[#2A1003]/28 via-black/10 to-[#1F0B02]/42'
        }`}
      />
    </>
  );
}
