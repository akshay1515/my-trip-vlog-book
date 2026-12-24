import { useState } from 'react';
import { ArrowDown, ArrowUpRight, CheckCircle2, Navigation } from 'lucide-react';
import { buildFullDayOsmUrl, t, tr } from '../data/tripData';
import { useIntersectionReveal } from '../hooks/useIntersectionReveal';
import type { CrossedStopRecord, Lang, LocalizedText, TripDay, TripMeta } from '../types/trip';

const CHAPTER_VISTA_NOTES: Record<number, LocalizedText> = {
  1: {
    en: 'Golden sunset panoramas across Bhuj from Bhujiyo Hill & Smritivan',
    gu: 'ભુજિયા ડુંગર અને સ્મૃતિવન પરથી ભુજનો સુવર્ણ સૂર્યાસ્ત નજારો',
    hi: 'भुजियो पहाड़ी और स्मृतिवन से पूरे भुज का सुनहरा सूर्यास्त दृश्य',
  },
  2: {
    en: 'Sacred western shrines, Arabian Sea horizons & sculpted Kadiya Dhro canyons',
    gu: 'પવિત્ર મંદિરો, અરબી સમુદ્રના કિનારા અને કડિયા ધ્રોની અનોખી ખીણો',
    hi: 'पावन पश्चिमी मंदिर, अरब सागर का क्षितिज और कड़िया ध्रो की तराशी हुई घाटियाँ',
  },
  3: {
    en: 'Royal palace domes, quiet marble courtyards & sunset waves on Mandvi Beach',
    gu: 'શાહી મહેલના ગુંબજ, આરસની કોતરણી અને માંડવી બીચની સુવર્ણ સાંજ',
    hi: 'शाही महल के गुंबद, शांत संगमरमर प्रांगण और मांडवी बीच की सुनहरी लहरें',
  },
  4: {
    en: '360° hilltop views at Kalo Dungar & moonlit salt horizons across the White Rann',
    gu: 'કાળા ડુંગર પરથી વિશાળ દૃશ્ય અને ધોરડોના અનંત સફેદ રણની ચાંદની',
    hi: 'कालो डूंगर से 360° शिखर दृश्य और सफ़ेद रण की चाँदनी में चमकता क्षितिज',
  },
  5: {
    en: 'Mirror-like Road to Heaven causeway & ancient Harappan ruins at Dholavira',
    gu: 'આકાશનું પ્રતિબિંબ પાડતો રોડ ટુ હેવન અને પ્રાચીન ધોળાવીરા નગરી',
    hi: 'आकाश को दर्शाता रोड टू हेवन कॉज़वे और धोलावीरा की प्राचीन हड़प्पा विरासत',
  },
  6: {
    en: 'Carved sandstone architecture & stepped Surya Kund reflections at Modhera',
    gu: 'મોઢેરા સૂર્યમંદિરની અદ્ભુત શિલ્પકળા અને સૂર્યકુંડનું મનોહર દૃશ્ય',
    hi: 'मोढेरा सूर्य मंदिर की उत्कृष्ट शिल्पकला और सीढ़ीदार सूर्य कुंड की मनोहारी झलक',
  },
};

interface ParallaxJourneyChaptersProps {
  lang: Lang;
  tripDays: TripDay[];
  selectedDay: number;
  crossedStops: Record<string, CrossedStopRecord>;
  onOpenDayPlan: (dayNumber: number) => void;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
}

interface ChapterCardProps {
  day: TripDay;
  idx: number;
  lang: Lang;
  isSelected: boolean;
  allDone: boolean;
  vista: LocalizedText;
  hasFailedImage: boolean;
  onImageError: () => void;
  onOpenDayPlan: (dayNumber: number) => void;
}

function ChapterCard({
  day,
  idx,
  lang,
  isSelected,
  allDone,
  vista,
  hasFailedImage,
  onImageError,
  onOpenDayPlan,
}: ChapterCardProps) {
  const { ref, isVisible, prefersReducedMotion } = useIntersectionReveal<HTMLDivElement>({
    threshold: 0.06,
    rootMargin: '0px 0px -24px 0px',
  });

  return (
    <div
      ref={ref}
      style={
        !prefersReducedMotion
          ? { transitionDelay: `${Math.min((idx % 3) * 60, 140)}ms` }
          : undefined
      }
      className={`h-full transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <article
        className={`group h-full rounded-2xl overflow-hidden bg-[#191613] border transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col will-change-transform hover:shadow-[0_16px_32px_-8px_rgba(0,0,0,0.55)] ${
          prefersReducedMotion ? '' : 'hover:-translate-y-1'
        } ${isSelected ? 'border-[#F4B972]/65' : 'border-white/12 hover:border-white/25'}`}
      >
        <button
          type="button"
          onClick={() => onOpenDayPlan(day.dayNumber)}
          className="relative aspect-[16/10] w-full overflow-hidden bg-[#1F1B17] text-left cursor-pointer block"
        >
          {day.heroImage && !hasFailedImage ? (
            <img
              src={day.heroImage}
              alt={t(day.heroCaption, lang)}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={onImageError}
              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1D3557] via-[#27201B] to-[#12100E]" />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-[#F4B972]">
              <span>
                {String(idx + 1).padStart(2, '0')} · {t(day.dateShort, lang)} · {day.totalKm} km
              </span>
              {allDone && <CheckCircle2 className="w-3.5 h-3.5 text-[#7FD3A8]" />}
            </div>
            <h3 className="mt-1 font-display text-lg font-semibold text-[#FAF8F4] leading-snug">
              {t(day.title, lang)}
            </h3>
          </div>
        </button>

        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <p className="text-xs text-[#FAF8F4]/72 leading-relaxed line-clamp-2">
            {t(vista, lang)}
          </p>

          <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={() => onOpenDayPlan(day.dayNumber)}
              className="font-semibold text-[#F4B972] hover:text-amber-200 transition-colors cursor-pointer"
            >
              {tr(
                lang,
                `Day ${day.dayNumber} Stops →`,
                `દિવસ ${day.dayNumber} સ્થળો →`,
                `दिन ${day.dayNumber} पड़ाव →`,
              )}
            </button>

            <a
              href={buildFullDayOsmUrl(day.stops)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#FAF8F4]/75 hover:text-white transition-colors"
            >
              <Navigation className="w-3 h-3" />
              <span>{tr(lang, 'Route', 'રૂટ', 'रूट')}</span>
              <ArrowUpRight className="w-3 h-3 opacity-75" />
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}

export function ParallaxJourneyChapters({
  lang,
  tripDays,
  selectedDay,
  crossedStops,
  onOpenDayPlan,
  tripMeta,
  isKutchTrip = true,
}: ParallaxJourneyChaptersProps) {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  return (
    <section
      id="chapters"
      aria-label={tr(lang, `${tripDays.length}-Day Visual Journey Chapters`, `${tripDays.length}-દિવસની પ્રવાસ ઝલક`, `${tripDays.length}-दिवसीय दृश्य यात्रा अध्याय`)}
      className="py-12 lg:py-16 bg-[#12100E] text-[#FAF8F4] border-t border-white/10"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/12 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#FAF8F4]/60 mb-1.5">
              {tr(lang, '04. Visual Chapters', '૦૪. પ્રવાસ ઝલક', '04. दृश्य अध्याय')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#FAF8F4]">
              {isKutchTrip
                ? tr(lang, 'Six Horizons of Kutch', 'કચ્છના ૬ દિવસોની ઝલક', 'कच्छ के छह क्षितिज')
                : `${tripDays.length}-${tr(lang, 'Day Route Across', 'દિવસીય પ્રવાસ —', 'दिवसीय यात्रा —')} ${tripMeta?.destination || 'Trip'}`}
            </h2>
            <p className="mt-1.5 text-sm text-[#FAF8F4]/72">
              {tr(
                lang,
                'Click any chapter to open that day’s detailed stops or launch its route.',
                'જે-તે દિવસના સ્થળો અથવા રૂટ જોવા માટે કોઈપણ કાર્ડ પસંદ કરો.',
                'उस दिन के पड़ाव या रूट देखने के लिए कोई भी अध्याय चुनें।',
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenDayPlan(selectedDay)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/20 text-[#FAF8F4] text-xs font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <span>{tr(lang, 'Go to Day Planner', 'ડે પ્લાનર પર જાઓ', 'डे प्लानर पर जाएँ')}</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clean Scenic Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tripDays.map((day, idx) => {
            const crossedCount = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
            const allDone = day.stops.length > 0 && crossedCount === day.stops.length;
            const isSelected = day.dayNumber === selectedDay;
            const vista = isKutchTrip
              ? CHAPTER_VISTA_NOTES[day.dayNumber] ?? day.tagline
              : day.tagline;

            return (
              <ChapterCard
                key={day.dayNumber}
                day={day}
                idx={idx}
                lang={lang}
                isSelected={isSelected}
                allDone={allDone}
                vista={vista}
                hasFailedImage={Boolean(failedImages[day.dayNumber])}
                onImageError={() =>
                  setFailedImages((prev) => ({ ...prev, [day.dayNumber]: true }))
                }
                onOpenDayPlan={onOpenDayPlan}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
