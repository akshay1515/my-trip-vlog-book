import { useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, Calculator, Map as MapIcon } from 'lucide-react';
import { IMAGES, UI_COPY, t, tr } from '../data/tripData';
import { formatINR } from '../hooks/useFuelCalculator';
import type { Lang, TripMeta, VehicleProfile } from '../types/trip';
import { useHeroParallax } from './ParallaxLayer';

export interface HeroParallaxSectionProps {
  lang: Lang;
  heroImgFailed: boolean;
  onHeroImgError: () => void;
  onOpenFuelWidget: () => void;
  onOpenChapters?: () => void;
  onOpenRouteMap?: () => void;
  totalKm: number;
  activeVehicle: VehicleProfile;
  estimatedFuelCost: number;
  tripMeta?: TripMeta;
  dayCount?: number;
  isKutchTrip?: boolean;
}

export function HeroParallaxSection({
  lang,
  heroImgFailed,
  onHeroImgError,
  onOpenFuelWidget,
  onOpenChapters,
  onOpenRouteMap,
  totalKm,
  estimatedFuelCost,
  tripMeta,
  dayCount = 6,
  isKutchTrip = true,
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

  const kickerText = isKutchTrip
    ? t(UI_COPY.hero.kicker, lang)
    : `${tripMeta?.origin || 'Home'} → ${tripMeta?.destination || 'Destination'}${
        tripMeta?.startDate ? ` · ${tripMeta.startDate}` : ''
      }`;
  const headlineText = isKutchTrip
    ? t(UI_COPY.hero.headline, lang)
    : tripMeta?.title || 'Custom Trip Plan';
  const leadText = isKutchTrip
    ? t(UI_COPY.hero.lead, lang)
    : tripMeta?.notesSummary ||
      tr(
        lang,
        `Explore your ${dayCount}-day itinerary for ${tripMeta?.destination || 'this route'}, manage pace & offline briefs, and share updates.`,
        `${tripMeta?.destination || 'આ રૂટ'} માટે ${dayCount}-દિવસનો પ્રવાસ પ્લાન, ગતિ અને ઓફલાઇન બ્રીફ મેનેજ કરો.`,
        `${tripMeta?.destination || 'इस रूट'} के लिए ${dayCount}-दिन की यात्रा योजना, गति और ऑफ़लाइन ब्रीफ़ देखें।`,
      );
  const dateStatsValue = isKutchTrip
    ? t(UI_COPY.stats.days.value, lang)
    : tripMeta?.startDate
      ? `${dayCount} ${tr(lang, dayCount === 1 ? 'Day' : 'Days', 'દિવસ', 'दिन')} · ${tripMeta.startDate}`
      : `${dayCount} ${tr(lang, dayCount === 1 ? 'Day' : 'Days', 'દિવસ', 'दिन')}`;
  const crewStatsValue = isKutchTrip
    ? t(UI_COPY.stats.crew.value, lang)
    : tripMeta?.crewSummary || tr(lang, 'Travel Crew', 'મુસાફરો', 'यात्री दल');

  return (
    <section ref={heroRef} className="relative overflow-x-clip">
      {/* Full-Bleed Cinematic Curtain Parallax Stage */}
      <div className="relative min-h-[62vh] lg:min-h-[68vh] w-full overflow-hidden bg-[#12100E] flex flex-col justify-between">
        {/* Oversized Background Photograph (Flagship Kutch uses Road-to-Heaven photo; custom trips use rich atmospheric canvas) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[10%] -inset-y-[26%] overflow-hidden"
        >
          {isKutchTrip && !heroImgFailed ? (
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
            <div className="w-full h-full bg-gradient-to-br from-[#1D3557] via-[#26201B] to-[#12100E]" />
          )}

          {/* Shifting warm desert sun glow */}
          {!prefersReducedMotion && (
            <motion.div
              style={{ x: bgSunX, y: bgSunY }}
              className="absolute -top-24 right-[8%] w-[540px] h-[540px] rounded-full bg-[radial-gradient(circle,rgba(244,185,114,0.22)_0%,rgba(196,69,43,0.08)_42%,rgba(196,69,43,0)_72%)] mix-blend-screen will-change-transform"
            />
          )}
        </div>

        {/* Measured Contrast Scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12100E]/74 via-[#12100E]/42 to-[#12100E]/88"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#12100E]/78 via-[#12100E]/34 to-transparent"
        />

        {/* Top Route Line Metadata */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-[13px] text-[#FAF8F4]/82">
          <span className="font-medium text-[#F4B972]">{kickerText}</span>
          <span className="font-mono-num tabular-nums text-[#FAF8F4]/78">
            {isKutchTrip
              ? tr(
                  lang,
                  `NH-27 · Road to Heaven · ~${totalKm.toLocaleString('en-IN')} km`,
                  `NH-27 · રોડ ટુ હેવન · ~${totalKm.toLocaleString('en-IN')} કિ.મી.`,
                  `NH-27 · रोड टू हेवन · ~${totalKm.toLocaleString('en-IN')} किमी`,
                )
              : `${tripMeta?.destination || 'Route'} · ~${totalKm.toLocaleString('en-IN')} km`}
          </span>
        </div>

        {/* Center Foreground Editorial Typography & Actions */}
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
              {headlineText}
            </h1>
            <p className="mt-5 text-[15px] sm:text-lg leading-relaxed text-[#FAF8F4]/86 max-w-2xl">
              {leadText}
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenChapters}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C4452B] text-[#FAF8F4] text-sm font-semibold hover:bg-[#AA3720] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {tr(
                    lang,
                    `Scroll ${dayCount}-Day Chapters`,
                    `${dayCount}-દિવસની ઝલક સ્ક્રોલ કરો`,
                    `${dayCount}-दिनों की झलक स्क्रॉल करें`,
                  )}
                </span>
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenRouteMap}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/25 bg-black/35 backdrop-blur-xs text-[#FAF8F4] text-sm font-medium hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapIcon className="w-4 h-4 text-[#F4B972]" />
                <span>{t(UI_COPY.hero.ctaSecondary, lang)}</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Bottom Foreground Photo Credit / Trip Status */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
          <motion.p
            style={prefersReducedMotion ? undefined : { y: captionY }}
            className="pt-4 border-t border-white/15 text-xs sm:text-sm text-[#FAF8F4]/78 font-medium max-w-md will-change-transform"
          >
            {isKutchTrip
              ? t(UI_COPY.hero.photoCredit, lang)
              : `${tripMeta?.crewSummary || 'Travel Crew'} · ${tripMeta?.status ? tripMeta.status.toUpperCase() : 'PLANNING'}`}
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
                {dateStatsValue}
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
                {crewStatsValue}
              </dd>
            </div>
          </motion.dl>
        </div>
      </div>
    </section>
  );
}
