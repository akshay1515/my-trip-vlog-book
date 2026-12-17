import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import Lenis from 'lenis';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

/**
 * Ultra-silky cinema spring tuned to pair with Lenis 1.6s inertia (bdsn.club intensity: 16).
 * Used for full-bleed photographs, curtain panels, and large visual windows.
 */
export const CINEMA_PARALLAX_SPRING = {
  stiffness: 68,
  damping: 24,
  mass: 0.52,
  restDelta: 0.0005,
};

/**
 * Slightly crisper foreground spring so headlines, cards, and route markers separate cleanly
 * from slower background photography while staying effortlessly legible.
 */
export const FOREGROUND_PARALLAX_SPRING = {
  stiffness: 86,
  damping: 26,
  mass: 0.42,
  restDelta: 0.0005,
};

/**
 * Global Lenis inertial smooth-scroll provider calibrated to bdsn.club's 1.6s weighted glide.
 * Automatically respects prefers-reduced-motion and preserves native scrolling inside modals/textareas.
 */
export function SmoothScrollProvider() {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') return;

    const lenis = new Lenis({
      duration: 1.6,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.15,
      prevent: (node) => {
        if (!(node instanceof HTMLElement)) return false;
        return Boolean(
          node.closest('[role="dialog"], [data-lenis-prevent], textarea, select')
        );
      },
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    // Intercept same-page hash link clicks so anchor navigation glides smoothly with Lenis
    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.querySelector(hash);
      if (dest instanceof HTMLElement) {
        event.preventDefault();
        lenis.scrollTo(dest, { offset: -68, duration: 1.35 });
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [prefersReducedMotion]);

  return null;
}

/**
 * Thin spring-smoothed scroll-progress ribbon anchored to the bottom edge of the sticky header.
 */
export function ScrollProgressRibbon() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 105,
    damping: 26,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] origin-left bg-gradient-to-r from-[#C4452B] via-[#C97D20] to-[#2E634D]"
    />
  );
}

/**
 * Deep multi-plane ambient Kutch desert & coastal horizon washes drifting slower than page scroll.
 */
export function ParallaxBackdrop() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 58,
    damping: 24,
    mass: 0.6,
  });

  const slowDriftY = useTransform(smoothScrollY, [0, 6200], [0, -380]);
  const slowDriftX = useTransform(smoothScrollY, [0, 6200], [0, -48]);
  const midDriftY = useTransform(smoothScrollY, [0, 6200], [0, -640]);
  const midDriftX = useTransform(smoothScrollY, [0, 6200], [0, 56]);
  const counterDriftY = useTransform(smoothScrollY, [0, 6200], [0, 280]);

  if (prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Warm Rann sunset terracotta wash (upper right, deep slow plane) */}
      <motion.div
        style={{ y: slowDriftY, x: slowDriftX }}
        className="absolute -top-28 -right-24 w-[480px] h-[480px] rounded-full bg-[radial-gradient(circle,rgba(196,69,43,0.09)_0%,rgba(196,69,43,0)_70%)] will-change-transform"
      />
      {/* Deep Kutch indigo & Arabian Sea horizon wash (mid-left, mid plane) */}
      <motion.div
        style={{ y: midDriftY, x: midDriftX }}
        className="absolute top-[36vh] -left-32 w-[540px] h-[540px] rounded-full bg-[radial-gradient(circle,rgba(29,53,87,0.075)_0%,rgba(29,53,87,0)_70%)] will-change-transform"
      />
      {/* Soft sage oasis accent (lower right, opposing drift plane) */}
      <motion.div
        style={{ y: counterDriftY }}
        className="absolute top-[74vh] right-[6vw] w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(46,99,77,0.075)_0%,rgba(46,99,77,0)_70%)] will-change-transform"
      />
    </div>
  );
}

/**
 * Coordinated full-bleed cinematic Hero parallax hook calibrated to bdsn.club's
 * slow curtain sweep, continuous optical zoom, and layered foreground separation.
 */
export function useHeroParallax(heroRef: RefObject<HTMLElement | null>) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const smoothBg = useSpring(scrollYProgress, CINEMA_PARALLAX_SPRING);
  const smoothFg = useSpring(scrollYProgress, FOREGROUND_PARALLAX_SPRING);

  // Deep Background Plane: Road to Heaven drags deeply with continuous cinema zoom (1.0 -> 1.24)
  const bgPhotoY = useTransform(smoothBg, [0, 1], ['-6%', '26%']);
  const bgPhotoScale = useTransform(smoothBg, [0, 1], [1.0, 1.24]);
  const bgPhotoOpacity = useTransform(smoothBg, [0, 0.7, 1], [0.96, 0.78, 0.42]);

  // Ambient Desert Sun Halo: drifts obliquely across the full-bleed horizon
  const bgSunX = useTransform(smoothBg, [0, 1], ['-8%', '16%']);
  const bgSunY = useTransform(smoothBg, [0, 1], ['0%', '28%']);

  // Mid-Foreground Typography Plane: lifts noticeably faster than the sweeping landscape
  const headlineY = useTransform(smoothFg, [0, 1], [0, -82]);
  const headlineOpacity = useTransform(smoothFg, [0, 0.65, 1], [1, 0.94, 0.38]);

  // Foreground Kinetic Crew Plane: avatars lift smoothly while Tata Punch glides forward on the road
  const crewY = useTransform(smoothFg, [0, 1], [0, -38]);
  const punchX = useTransform(smoothFg, [0, 1], [0, 72]);

  // Foreground Photo Credit Plane
  const captionY = useTransform(smoothFg, [0, 1], [0, -30]);

  // Lower Summary Strip Plane: eases cleanly upward into the next chapter
  const statsY = useTransform(smoothFg, [0, 1], [0, -22]);

  return {
    prefersReducedMotion: Boolean(prefersReducedMotion),
    bgPhotoY,
    bgPhotoScale,
    bgPhotoOpacity,
    bgSunX,
    bgSunY,
    headlineY,
    headlineOpacity,
    crewY,
    punchX,
    captionY,
    statsY,
  };
}

interface ParallaxImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Vertical parallax travel distance in px (default 78 for bdsn.club-style deep curtain feel) */
  distance?: number;
  /** Peak scale factor during scroll zoom (default 1.20) */
  scale?: number;
  /** Adds an opposing warm desert sunlight sheen across the photo */
  showDepthGlow?: boolean;
  /** Enables exact bdsn.club scroll-linked optical zoom (0.90 -> 1.20) & luminance arc (0.55 -> 1.0 -> 0.68) */
  cinematicSweep?: boolean;
  onError?: () => void;
}

/**
 * Oversized-bleed masked depth-window parallax image.
 * Inner media extends past container bounds (124% x 136%) so deep vertical travel and
 * 0.90 -> 1.20 cinema zoom never expose empty edges at any scroll offset.
 */
export function ParallaxImage({
  src,
  alt,
  className = '',
  distance = 78,
  scale = 1.16,
  showDepthGlow = false,
  cinematicSweep = false,
  onError,
}: ParallaxImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  const isLoaded = loadedSrc === src;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, CINEMA_PARALLAX_SPRING);

  // Proportional vertical travel safely bounded inside the 136% bleed frame so edges never expose
  const pctTravel = Math.min(9, Math.max(5, Math.round((distance / 78) * 8)));
  const y = useTransform(smoothProgress, [0, 1], [`-${pctTravel}%`, `${pctTravel}%`]);
  const peakScale = Math.min(1.18, Math.max(1.1, scale));
  const dynamicScale = useTransform(
    smoothProgress,
    [0, 0.5, 1],
    cinematicSweep
      ? [1.02, Math.min(1.09, peakScale - 0.05), peakScale]
      : [1.03, Math.min(1.08, peakScale - 0.04), peakScale]
  );
  const glowY = useTransform(smoothProgress, [0, 1], [`${pctTravel}%`, `-${pctTravel}%`]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden bg-[#EAE1D2] dark:bg-[#231F1B] ${className}`}
    >
      {/* Subtle warm skeleton shimmer while decoding uncached image */}
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#EFE7D8] via-[#E5D9C4] to-[#EFE7D8] dark:from-[#221E1A] dark:via-[#2B2520] dark:to-[#221E1A] animate-pulse"
        />
      )}
      <motion.img
        ref={imgRef}
        src={src}
        alt={alt}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoadedSrc(src)}
        onError={onError}
        style={
          prefersReducedMotion
            ? undefined
            : { y, scale: dynamicScale }
        }
        className={`absolute -inset-x-[8%] -inset-y-[18%] w-[116%] h-[136%] max-w-none object-cover object-center will-change-transform transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {showDepthGlow && !prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ y: glowY }}
          className="pointer-events-none absolute -inset-x-10 -inset-y-14 bg-[radial-gradient(ellipse_at_top_right,rgba(255,244,224,0.2)_0%,rgba(255,244,224,0)_58%)] mix-blend-soft-light will-change-transform"
        />
      )}
    </div>
  );
}

interface ParallaxFloatProps {
  children: ReactNode;
  className?: string;
  /** Vertical parallax offset in px; positive drifts downward, negative lifts upward while scrolling */
  offset?: number;
  /** Optional horizontal parallax drift in px */
  horizontalOffset?: number;
  /** Optional subtle scroll-linked scale arc [startScale, endScale] */
  scaleRange?: [number, number];
}

/**
 * Multi-plane scroll parallax layer for editorial columns, stamps, briefing cards, and floating accents.
 */
export function ParallaxFloat({
  children,
  className = '',
  offset = 24,
  horizontalOffset = 0,
  scaleRange,
}: ParallaxFloatProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, FOREGROUND_PARALLAX_SPRING);

  const y = useTransform(smoothProgress, [0, 1], [offset, -offset]);
  const x = useTransform(smoothProgress, [0, 1], [-horizontalOffset, horizontalOffset]);
  const scale = useTransform(
    smoothProgress,
    [0, 1],
    scaleRange ?? [1, 1]
  );

  const motionStyle = prefersReducedMotion
    ? undefined
    : {
        y,
        ...(horizontalOffset !== 0 ? { x } : {}),
        ...(scaleRange ? { scale } : {}),
      };

  return (
    <motion.div
      ref={ref}
      style={motionStyle}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxTimelineTrackProps {
  children: ReactNode;
  className?: string;
}

/**
 * Top-down stylized family SUV (Tata Punch dual-tone inspired) driving down the vertical highway rail.
 */
function TopDownRoadCarSvg() {
  return (
    <svg
      width="26"
      height="44"
      viewBox="0 0 26 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      {/* Warm headlight cones shining ahead (downward along road) */}
      <path d="M5 36 L1.5 43.5 L9.5 43.5 L8.5 36 Z" fill="url(#carHeadlightLeft)" />
      <path d="M17.5 36 L16.5 43.5 L24.5 43.5 L21 36 Z" fill="url(#carHeadlightRight)" />

      {/* 4 Wheels */}
      <rect x="1" y="7.5" width="3" height="7" rx="1.2" fill="#151515" />
      <rect x="22" y="7.5" width="3" height="7" rx="1.2" fill="#151515" />
      <rect x="1" y="24" width="3" height="7" rx="1.2" fill="#151515" />
      <rect x="22" y="24" width="3" height="7" rx="1.2" fill="#151515" />

      {/* Side mirrors */}
      <rect x="1.5" y="20.5" width="2.5" height="2" rx="0.8" fill="#1D3557" />
      <rect x="22" y="20.5" width="2.5" height="2" rx="0.8" fill="#1D3557" />

      {/* SUV Body (Tropical Mist White with subtle slate bumper trim) */}
      <rect
        x="3.2"
        y="3"
        width="19.6"
        height="34"
        rx="5.5"
        fill="#FAF8F4"
        stroke="#1D3557"
        strokeWidth="1.2"
      />

      {/* Hood crease lines (pointing down / forward) */}
      <path d="M8 28.5 L8 35" stroke="#DDD4C3" strokeWidth="1" strokeLinecap="round" />
      <path d="M18 28.5 L18 35" stroke="#DDD4C3" strokeWidth="1" strokeLinecap="round" />

      {/* Rear window */}
      <rect x="6" y="5.5" width="14" height="4.2" rx="1.8" fill="#273447" />

      {/* Dual-tone Indigo / Charcoal Roof + Roof Rails */}
      <rect x="5.4" y="10.5" width="15.2" height="12.5" rx="2.6" fill="#1D3557" />
      <line x1="6.8" y1="11.5" x2="6.8" y2="22" stroke="#9AA9BE" strokeWidth="0.9" strokeLinecap="round" />
      <line x1="19.2" y1="11.5" x2="19.2" y2="22" stroke="#9AA9BE" strokeWidth="0.9" strokeLinecap="round" />

      {/* Panoramic front windshield (facing down) */}
      <path
        d="M5.6 22.8 H20.4 L21.2 27.6 Q13 29.2 4.8 27.6 Z"
        fill="#1E293B"
      />
      <path d="M7.5 24.4 L11 26.8" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeLinecap="round" />

      {/* Bright LED DRL headlamps (bottom/front edge) */}
      <rect x="5" y="34.8" width="4.2" height="1.6" rx="0.8" fill="#FFE69A" />
      <rect x="16.8" y="34.8" width="4.2" height="1.6" rx="0.8" fill="#FFE69A" />

      {/* Red tail-lights (top/rear edge) */}
      <rect x="5.2" y="3.5" width="3.8" height="1.4" rx="0.7" fill="#E04F33" />
      <rect x="17" y="3.5" width="3.8" height="1.4" rx="0.7" fill="#E04F33" />

      <defs>
        <linearGradient id="carHeadlightLeft" x1="5" y1="36" x2="5" y2="43.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE68A" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FDE68A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="carHeadlightRight" x1="20" y1="36" x2="20" y2="43.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE68A" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FDE68A" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Scroll-linked vertical highway journey road wrapping the chronological itinerary stops.
 * On desktop (`lg:`), renders an asphalt two-lane highway with dashed markings, travelled highlight,
 * and the family's Tata Punch driving smoothly down the road as you scroll.
 */
export function ParallaxTimelineTrack({ children, className = '' }: ParallaxTimelineTrackProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollY } = useScroll();
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start 72%', 'end 68%'],
  });

  const targetProgress = useMotionValue(0);
  const smoothProgress = useSpring(targetProgress, FOREGROUND_PARALLAX_SPRING);
  const carTop = useTransform(smoothProgress, [0, 1], ['2%', '98%']);

  const [travelDir, setTravelDir] = useState<'down' | 'up'>('down');
  const prevScrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);
  const lastDirRef = useRef<'down' | 'up'>('down');
  const turningHoldUntilRef = useRef<number>(0);
  const flushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    targetProgress.set(scrollYProgress.get());
    return () => {
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
    };
  }, [scrollYProgress, targetProgress]);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const prev = prevScrollYRef.current;
    const delta = latest - prev;
    if (Math.abs(delta) < 1.5) return;
    prevScrollYRef.current = latest;

    const nextDir: 'down' | 'up' = delta < 0 ? 'up' : 'down';
    if (nextDir !== lastDirRef.current) {
      lastDirRef.current = nextDir;
      setTravelDir(nextDir);
      // Pause forward travel briefly while the car pivots 180deg to face the new direction
      turningHoldUntilRef.current = performance.now() + 170;
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
      flushTimerRef.current = window.setTimeout(() => {
        turningHoldUntilRef.current = 0;
        targetProgress.set(scrollYProgress.get());
      }, 175);
    }
  });

  useMotionValueEvent(scrollYProgress, 'change', (latestProgress) => {
    if (performance.now() >= turningHoldUntilRef.current) {
      targetProgress.set(latestProgress);
    }
  });

  return (
    <div ref={trackRef} className={`relative lg:pl-14 ${className}`}>
      {/* Desktop vertical asphalt highway track */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute left-1.5 top-4 bottom-4 w-8"
      >
        {/* Clipped asphalt road pill so all surface fills, shoulders & markings stay strictly inside */}
        <div className="absolute inset-0 rounded-full bg-[#2E2C29] dark:bg-[#191614] border-2 border-[#D6CBB8] dark:border-[#3D352E] shadow-inner overflow-hidden">
          {/* Inner shoulder border lines */}
          <div className="absolute inset-y-2 left-[3px] w-[1px] bg-[#FAF8F4]/30 rounded-full" />
          <div className="absolute inset-y-2 right-[3px] w-[1px] bg-[#FAF8F4]/30 rounded-full" />

          {/* Traveled road surface tint (follows progress behind the car, clipped cleanly) */}
          {!prefersReducedMotion && (
            <motion.div
              style={{ scaleY: smoothProgress }}
              className="absolute inset-0 origin-top bg-gradient-to-b from-[#2E634D]/45 via-[#C97D20]/30 to-[#C4452B]/35 will-change-transform"
            />
          )}

          {/* Crisp dashed highway centerline via repeating SVG pattern */}
          <svg
            className="absolute inset-0 w-full h-full opacity-85"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="kutchHighwayCenterDashes"
                width="28"
                height="26"
                patternUnits="userSpaceOnUse"
              >
                <rect x="12.75" y="4" width="2.5" height="14" rx="1.25" fill="#F6E9CE" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#kutchHighwayCenterDashes)" />
          </svg>
        </div>

        {/* Travelling Family Car (rotates 180deg to face upward when scrolling up) */}
        {!prefersReducedMotion ? (
          <motion.div
            style={{ top: carTop }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 will-change-transform"
          >
            <motion.div
              animate={{ rotate: travelDir === 'up' ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24, mass: 0.35 }}
              className="origin-center will-change-transform"
            >
              <TopDownRoadCarSvg />
            </motion.div>
          </motion.div>
        ) : (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20">
            <TopDownRoadCarSvg />
          </div>
        )}
      </div>

      <div className="space-y-4">{children}</div>
    </div>
  );
}

interface ParallaxStopCardProps {
  children: ReactNode;
  index: number;
  isCrossed?: boolean;
  isBreak?: boolean;
  isCustom?: boolean;
}

/**
 * Subtle per-stop multi-depth scroll wrapper with gentle optical scale settle and a roadside milestone pin.
 */
export function ParallaxStopCard({
  children,
  index,
  isCrossed = false,
  isBreak = false,
  isCustom = false,
}: ParallaxStopCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, FOREGROUND_PARALLAX_SPRING);

  const travel = index % 2 === 0 ? 14 : 20;
  const y = useTransform(smoothProgress, [0, 1], [travel, -travel]);
  const x = useTransform(smoothProgress, [0, 0.24, 1], [8, 0, 0]);
  const scale = useTransform(smoothProgress, [0, 0.22, 0.85, 1], [0.985, 1, 1, 0.992]);
  const opacity = useTransform(smoothProgress, [0, 0.16, 1], [0.84, 1, 1]);

  const nodeColor = isCrossed
    ? 'bg-[#2E634D] border-[#9EC5B2]'
    : isCustom
      ? isBreak
        ? 'bg-[#C97D20] border-[#FDE68A] ring-4 ring-[#C97D20]/25'
        : 'bg-[#C4452B] border-[#FECACA] ring-4 ring-[#C4452B]/25'
      : isBreak
        ? 'bg-[#C97D20] border-[#F2DFBE]'
        : 'bg-[#1D3557] border-[#D3DCE8]';

  return (
    <motion.div
      ref={ref}
      style={prefersReducedMotion ? undefined : { y, x, scale, opacity }}
      className="relative will-change-transform"
    >
      {/* Roadside exit milestone pin & shoulder tick connecting card to the highway */}
      <span
        aria-hidden="true"
        className={`hidden lg:block absolute -left-[18px] top-[34px] w-[18px] h-[2px] ${
          isCustom ? 'bg-[#C4452B]/60 dark:bg-[#F07C62]/65' : 'bg-[#D8CDB9] dark:bg-[#423A32]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`hidden lg:block absolute -left-[24px] top-7 w-3.5 h-3.5 rounded-full border-2 shadow-xs transition-colors z-10 ${nodeColor}`}
      />
      {children}
    </motion.div>
  );
}
