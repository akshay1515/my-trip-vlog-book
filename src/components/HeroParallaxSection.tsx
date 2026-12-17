import { useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, Calculator, Map as MapIcon } from 'lucide-react';
import { IMAGES, UI_COPY, t, tr } from '../data/tripData';
import { formatINR } from '../hooks/useFuelCalculator';
import type { Lang, VehicleProfile } from '../types/trip';
import { useHeroParallax } from './ParallaxLayer';

export interface HeroParallaxSectionProps {
  lang: Lang;
  heroImgFailed: boolean;
  onHeroImgError: () => void;
  onOpenFuelWidget: () => void;
  totalKm: number;
  activeVehicle: VehicleProfile;
  estimatedFuelCost: number;
}

export function HeroParallaxSection({
  lang,
  heroImgFailed,
  onHeroImgError,
  onOpenFuelWidget,
  totalKm,
  estimatedFuelCost,
}: HeroParallaxSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const {
    prefersReducedMotion,
    bgPhotoY,
    bgPhotoScale,
    bgPhotoOpacity,
    bgSunX,
    bgSunY,
    headlineY,
    headlineOpacity,
    captionY,
    statsY,
  } = useHeroParallax(heroRef);

  return (
    <section ref={heroRef} className="relative overflow-x-clip">
      {/* Full-Bleed Cinematic Curtain Parallax Stage */}
      <div className="relative min-h-[74vh] lg:min-h-[80vh] w-full overflow-hidden bg-[#12100E] flex flex-col justify-between">
        {/* Oversized Background Road-to-Heaven Photograph */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[10%] -inset-y-[26%] overflow-hidden"
        >
          {!heroImgFailed ? (
            <motion.img
              src={IMAGES.heroRoadToHeaven}
              alt={t(UI_COPY.hero.photoCredit, lang)}
              referrerPolicy="no-referrer"
              onError={onHeroImgError}
              style={
                prefersReducedMotion
                  ? undefined
                  : { y: bgPhotoY, scale: bgPhotoScale, opacity: bgPhotoOpacity }
              }
              className="w-full h-full object-cover will-change-transform"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1D3557] via-[#1C232B] to-[#12100E]" />
          )}

          {/* Shifting warm Rann desert sun glow */}
          {!prefersReducedMotion && (
            <motion.div
              style={{ x: bgSunX, y: bgSunY }}
              className="absolute -top-24 right-[8%] w-[540px] h-[540px] rounded-full bg-[radial-gradient(circle,rgba(244,185,114,0.22)_0%,rgba(196,69,43,0.08)_42%,rgba(196,69,43,0)_72%)] mix-blend-screen will-change-transform"
            />
          )}
        </div>

        {/* Measured Contrast Scrims for Razor-Sharp WCAG AA Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12100E]/74 via-[#12100E]/42 to-[#12100E]/88"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#12100E]/78 via-[#12100E]/34 to-transparent"
        />

        {/* Top Route Line Metadata (clean unboxed text) */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-[13px] text-[#FAF8F4]/82">
          <span className="font-medium text-[#F4B972]">{t(UI_COPY.hero.kicker, lang)}</span>
          <span className="font-mono-num tabular-nums text-[#FAF8F4]/78">
            {tr(
              lang,
              `NH-27 · Road to Heaven · ~${totalKm.toLocaleString('en-IN')} km`,
              `NH-27 · રોડ ટુ હેવન · ~${totalKm.toLocaleString('en-IN')} કિ.મી.`,
              `NH-27 · रोड टू हेवन · ~${totalKm.toLocaleString('en-IN')} किमी`,
            )}
          </span>
        </div>

        {/* Center Foreground Editorial Typography & Actions (Lifts faster than background photo) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          style={
            prefersReducedMotion
              ? undefined
              : { y: headlineY, opacity: headlineOpacity }
          }
          className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 will-change-transform"
        >
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] font-semibold tracking-tight text-[#FAF8F4] leading-[1.06]">
              {t(UI_COPY.hero.headline, lang)}
            </h1>
            <p className="mt-5 text-[15px] sm:text-lg leading-relaxed text-[#FAF8F4]/86 max-w-2xl">
              {t(UI_COPY.hero.lead, lang)}
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#chapters"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C4452B] text-[#FAF8F4] text-sm font-semibold hover:bg-[#AA3720] transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {tr(lang, 'Scroll 6-Day Chapters', '૬-દિવસની ઝલક સ્ક્રોલ કરો', '6-दिनों की झलक स्क्रॉल करें')}
                </span>
                <ArrowDown className="w-4 h-4" />
              </a>
              <a
                href="#route"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/25 bg-black/35 backdrop-blur-xs text-[#FAF8F4] text-sm font-medium hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <MapIcon className="w-4 h-4 text-[#F4B972]" />
                <span>{t(UI_COPY.hero.ctaSecondary, lang)}</span>
              </a>
            </div>
          </div>
        </motion.div>

        {/* Bottom Foreground Photo Credit */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
          <motion.p
            style={prefersReducedMotion ? undefined : { y: captionY }}
            className="pt-4 border-t border-white/15 text-xs sm:text-sm text-[#FAF8F4]/78 font-medium max-w-md will-change-transform"
          >
            {t(UI_COPY.hero.photoCredit, lang)}
          </motion.p>
        </div>
      </div>

      {/* Full-Width 4-Column Operational Summary Strip Anchored Below Full-Bleed Stage */}
      <div className="bg-[#FAF8F4] dark:bg-[#161412] border-b border-[#E4DBCB] dark:border-[#302A24]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.dl
            style={prefersReducedMotion ? undefined : { y: statsY }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-5 py-5 will-change-transform"
          >
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.days.label, lang)}</dt>
              <dd className="mt-1 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(UI_COPY.stats.days.value, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.distance.label, lang)}</dt>
              <dd className="mt-1 font-mono-num tabular-nums text-xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                ~{totalKm.toLocaleString('en-IN')} km
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.vehicle.label, lang)}</dt>
              <dd className="mt-1 font-mono-num tabular-nums text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {formatINR(estimatedFuelCost)}
              </dd>
              <button
                type="button"
                onClick={onOpenFuelWidget}
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#2E634D] dark:text-[#6EC29E] hover:underline underline-offset-2 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(lang, 'Open Fuel Estimator', 'ફ્યુઅલ ગણતરી ખોલો', 'ईंधन कैलकुलेटर खोलें')}
                </span>
              </button>
            </div>
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.crew.label, lang)}</dt>
              <dd className="mt-1 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(UI_COPY.stats.crew.value, lang)}
              </dd>
            </div>
          </motion.dl>
        </div>
      </div>
    </section>
  );
}
