import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Navigation,
  RotateCcw,
  Utensils,
} from 'lucide-react';
import {
  CUISINE_ROUTE_FILTERS,
  KUTCHI_DELICACIES,
  type CuisineRouteZone,
  type KutchiDelicacy,
  type KutchiEatery,
} from '../data/kutchiCuisineData';
import { t, tr } from '../data/tripData';
import type { InAppNavTarget } from '../types/navigation';
import type { Lang } from '../types/trip';

interface KutchiCuisineSectionProps {
  lang: Lang;
  tastedDishIds: string[];
  onToggleDishTasted: (dishId: string) => void;
  onResetTastedDishes: () => void;
  onSeedTastedDishes?: (legacyIds: string[]) => void;
  onJumpToDay: (dayNumber: number) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
}

type CulinaryViewMode = 'dishes' | 'schedule';

const LEGACY_TASTED_STORAGE_KEY = 'kutch_yatra_tasted_v1';

interface DishPhotoProps {
  dish: KutchiDelicacy;
  lang: Lang;
  className?: string;
  compact?: boolean;
}

function DishPhoto({
  dish,
  lang,
  className = 'aspect-[4/3]',
  compact = false,
}: DishPhotoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`w-full ${className} bg-gradient-to-br from-[#F2ECE1] via-[#E8DEC9] to-[#DFCEB2] dark:from-[#26211C] dark:via-[#201C18] dark:to-[#181512] flex flex-col items-center justify-center ${
          compact ? 'p-3' : 'p-6'
        } text-center`}
      >
        <Utensils
          className={`${compact ? 'w-5 h-5 mb-1' : 'w-8 h-8 mb-2'} text-[#9A3412]/75 dark:text-[#F07C62]/80`}
          aria-hidden="true"
        />
        <p
          className={`font-display font-semibold text-[#1D1A17] dark:text-[#F4EFE6] ${
            compact ? 'text-xs line-clamp-1' : 'text-lg'
          }`}
        >
          {t(dish.name, lang)}
        </p>
        {!compact && (
          <p className="mt-1 text-xs text-[#5E564C] dark:text-[#B5AA9B]">{t(dish.localSubtitle, lang)}</p>
        )}
      </div>
    );
  }

  return (
    <div className={`w-full ${className} overflow-hidden bg-[#EBE4D6] dark:bg-[#231F1B]`}>
      <img
        src={dish.imageSrc}
        alt={t(dish.imageAlt, lang)}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
      />
    </div>
  );
}

interface EateryActionRowProps {
  eatery: KutchiEatery;
  dishName?: KutchiDelicacy['name'];
  lang: Lang;
  onJumpToDay: (dayNumber: number) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
}

function EateryActionRow({
  eatery,
  dishName,
  lang,
  onJumpToDay,
  onNavigateInApp,
}: EateryActionRowProps) {
  return (
    <div className="py-3.5 first:pt-2.5 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
            {t(eatery.name, lang)}
          </span>
          <span className="text-xs text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-medium text-[#9A3412] dark:text-[#F07C62]">{t(eatery.town, lang)}</span>
          <span className="text-xs text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={() => onJumpToDay(eatery.dayNumber)}
            className="text-xs font-mono-num tabular-nums font-medium text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:underline underline-offset-4 transition-colors cursor-pointer"
          >
            {tr(
              lang,
              `Day ${eatery.dayNumber}`,
              `દિવસ ${eatery.dayNumber}`,
              `दिन ${eatery.dayNumber}`,
            )}
          </button>
        </div>

        <p className="mt-0.5 text-xs sm:text-[13px] text-[#463F37] dark:text-[#D5CCC0] leading-relaxed">
          {dishName ? (
            <>
              <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">{t(dishName, lang)}</span>
              <span className="text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">
                {' '}
                —{' '}
              </span>
            </>
          ) : null}
          {t(eatery.specialty, lang)}
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6257] dark:text-[#A89E90]">
          <span>{t(eatery.landmark, lang)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true" />
            <span>{t(eatery.timing, lang)}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num tabular-nums font-medium text-[#463F37] dark:text-[#D5CCC0]">
            {eatery.priceHint.replace('/ pack', tr(lang, '/ pack', '/ પેક', '/ पैक'))}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() =>
            onNavigateInApp({
              mode: 'point',
              dayNumber: eatery.dayNumber,
              destinationQuery: eatery.mapsQuery,
              destinationLabel: `${t(eatery.name, lang)} (${t(eatery.town, lang)})`,
              preferGpsOrigin: true,
              nonce: Date.now(),
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] hover:bg-[#2E634D] dark:hover:bg-[#2E634D] hover:text-[#FAF8F4] dark:hover:text-[#FAF8F4] hover:border-[#2E634D] dark:hover:border-[#2E634D] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB]"
        >
          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{tr(lang, 'Navigate', 'નેવિગેટ', 'नेविगेट')}</span>
        </button>
      </div>
    </div>
  );
}

function getDaySubtitle(dayNumber: number, lang: Lang): string {
  switch (dayNumber) {
    case 1:
      return tr(lang, 'Arrival & Bhuj Evening', 'આગમન અને ભુજ સાંજ', 'आगमन व भुज शाम');
    case 2:
      return tr(lang, 'Bhuj Heritage Loop', 'ભુજ હેરિટેજ ભ્રમણ', 'भुज हेरिटेज भ्रमण');
    case 3:
      return tr(lang, 'Mandvi Coastal Drive', 'માંડવી દરિયાકાંઠો', 'मांडवी तटीय सफ़र');
    case 4:
      return tr(lang, 'Bhirandiyara & White Rann', 'ભીરંડિયારા અને સફેદ રણ', 'भिरंडियारा व सफ़ेद रण');
    case 5:
      return tr(lang, 'Dholavira & East Trail', 'ધોળાવીરા અને પૂર્વ માર્ગ', 'धोलावीरा व पूर्वी मार्ग');
    default:
      return tr(lang, 'Return Highway Leg', 'પરત હાઇવે માર્ગ', 'वापसी हाईवे मार्ग');
  }
}

export function KutchiCuisineSection({
  lang,
  tastedDishIds,
  onToggleDishTasted,
  onResetTastedDishes,
  onSeedTastedDishes,
  onJumpToDay,
  onNavigateInApp,
}: KutchiCuisineSectionProps) {
  const [activeZone, setActiveZone] = useState<CuisineRouteZone>('all');
  const [viewMode, setViewMode] = useState<CulinaryViewMode>('dishes');
  const [selectedDishId, setSelectedDishId] = useState<string>(KUTCHI_DELICACIES[0].id);

  // Migrate pre-existing browser tasted dishes once into synced TripConfig if empty
  useEffect(() => {
    if (tastedDishIds.length > 0 || !onSeedTastedDishes) return;
    try {
      const raw = window.localStorage.getItem(LEGACY_TASTED_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const clean = parsed.filter((id): id is string => typeof id === 'string');
        if (clean.length > 0) {
          onSeedTastedDishes(clean);
        }
      }
      window.localStorage.removeItem(LEGACY_TASTED_STORAGE_KEY);
    } catch {
      // Ignore storage read errors
    }
  }, [onSeedTastedDishes, tastedDishIds.length]);

  const tastedIds = tastedDishIds;
  const toggleTasted = onToggleDishTasted;

  const filteredDelicacies = useMemo(() => {
    if (activeZone === 'all') return KUTCHI_DELICACIES;
    return KUTCHI_DELICACIES.filter((dish) => dish.routeZones.includes(activeZone));
  }, [activeZone]);

  // Keep selectedDishId synchronized with the active route filter
  useEffect(() => {
    if (filteredDelicacies.length === 0) return;
    if (!filteredDelicacies.some((d) => d.id === selectedDishId)) {
      setSelectedDishId(filteredDelicacies[0].id);
    }
  }, [filteredDelicacies, selectedDishId]);

  const activeDishIndex = useMemo(() => {
    const idx = filteredDelicacies.findIndex((d) => d.id === selectedDishId);
    return idx >= 0 ? idx : 0;
  }, [filteredDelicacies, selectedDishId]);

  const activeDish = filteredDelicacies[activeDishIndex] ?? KUTCHI_DELICACIES[0];

  const activeDishEateries = useMemo(() => {
    if (!activeDish) return [];
    if (activeZone === 'all') return activeDish.eateries;
    const matched = activeDish.eateries.filter((e) => e.routeZone === activeZone);
    return matched.length > 0 ? matched : activeDish.eateries;
  }, [activeDish, activeZone]);

  const groupedScheduleByDay = useMemo(() => {
    const byDay = new Map<
      number,
      Array<{ eatery: KutchiEatery; dishName: KutchiDelicacy['name']; dishId: string }>
    >();

    for (const dish of KUTCHI_DELICACIES) {
      for (const eatery of dish.eateries) {
        if (activeZone === 'all' || eatery.routeZone === activeZone) {
          const list = byDay.get(eatery.dayNumber) ?? [];
          list.push({ eatery, dishName: dish.name, dishId: dish.id });
          byDay.set(eatery.dayNumber, list);
        }
      }
    }

    return Array.from(byDay.entries()).sort((a, b) => a[0] - b[0]);
  }, [activeZone]);

  const totalEateriesCount = useMemo(
    () => KUTCHI_DELICACIES.reduce((sum, dish) => sum + dish.eateries.length, 0),
    [],
  );

  const tastedPercent = Math.round((tastedIds.length / KUTCHI_DELICACIES.length) * 100);
  const isSelectedTasted = tastedIds.includes(activeDish.id);

  const handleStepDish = (delta: number) => {
    if (filteredDelicacies.length <= 1) return;
    const nextIdx =
      (activeDishIndex + delta + filteredDelicacies.length) % filteredDelicacies.length;
    setSelectedDishId(filteredDelicacies[nextIdx].id);
  };

  return (
    <section
      id="cuisine"
      aria-labelledby="cuisine-heading"
      className="py-14 sm:py-18 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#12100E]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 1. Editorial Chapter Header + Clean Tasting Progress */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E4DBCB] dark:border-[#302A24]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#6B6257] dark:text-[#9A9083]">
              {tr(lang, '06. Kutchi Culinary Trail', '૦૬. કચ્છી સ્વાદ યાત્રા', '06. कच्छी स्वाद यात्रा')}
            </p>
            <h2
              id="cuisine-heading"
              className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6] [text-wrap:balance]"
            >
              {tr(
                lang,
                'Ten Regional Plates & Where to Stop Along the Loop',
                'કચ્છની ૧૦ અસલ વાનગીઓ અને રૂટ પરના વિશ્વસનીય સ્વાદ સ્થળો',
                'कच्छ के 10 प्रामाणिक व्यंजन और रास्ते के भरोसेमंद पड़ाव',
              )}
            </h2>
            <p className="mt-1.5 text-sm sm:text-[15px] text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
              {tr(
                lang,
                'Select any dish below to read local ordering tips and open turn-by-turn directions, or switch to the day-by-day route index.',
                'નીચે કોઈપણ વાનગી પસંદ કરીને ઓર્ડર ટિપ અને નેવિગેશન મેળવો, અથવા દિવસ મુજબ રૂટ યાદી જુઓ.',
                'नीचे किसी भी व्यंजन को चुनकर ऑर्डर टिप और नेविगेशन पाएँ, या दिन-वार रूट सूची देखें।',
              )}
            </p>
          </div>

          {/* Unboxed Tasting Progress + Reset */}
          <div className="shrink-0 flex flex-col sm:items-end gap-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#5E564C] dark:text-[#B5AA9B]">
              <span className="font-mono-num tabular-nums font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {tr(
                  lang,
                  `${tastedIds.length} / ${KUTCHI_DELICACIES.length} tasted`,
                  `${tastedIds.length} / ${KUTCHI_DELICACIES.length} ચાખ્યા`,
                  `${tastedIds.length} / ${KUTCHI_DELICACIES.length} चखे`,
                )}
              </span>
              <span className="text-[#BDB2A1] dark:text-[#6E655A]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num tabular-nums">
                {tr(
                  lang,
                  `${totalEateriesCount} verified stops`,
                  `${totalEateriesCount} વિશ્વસનીય સ્થળો`,
                  `${totalEateriesCount} प्रामाणिक ठिकाने`,
                )}
              </span>
              {tastedIds.length > 0 && (
                <>
                  <span className="text-[#BDB2A1] dark:text-[#6E655A]" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={onResetTastedDishes}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6B6257] dark:text-[#A89E90] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{tr(lang, 'Reset', 'રીસેટ', 'रीसेट')}</span>
                  </button>
                </>
              )}
            </div>
            {/* Hairline Tasting Progress Bar */}
            <div
              className="w-full sm:w-56 h-1 rounded-full bg-[#E8DFCE] dark:bg-[#302A24] overflow-hidden"
              aria-hidden="true"
            >
              <div
                className="h-full bg-[#2E634D] dark:bg-[#6EC29E] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] origin-left"
                style={{ transform: `scaleX(${tastedPercent / 100})` }}
              />
            </div>
          </div>
        </div>

        {/* 2. Unified Filter & View Control Toolbar */}
        <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Route Region Tabs */}
          <div
            role="tablist"
            aria-label={tr(
              lang,
              'Filter delicacies by route region',
              'રૂટ વિસ્તાર મુજબ વાનગીઓ ફિલ્ટર કરો',
              'मार्ग क्षेत्र के अनुसार व्यंजन फ़िल्टर करें',
            )}
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B]"
          >
            {CUISINE_ROUTE_FILTERS.map((filter) => {
              const isSelected = activeZone === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveZone(filter.id)}
                  className={`px-3 py-2 rounded-md text-xs sm:text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] ${
                    isSelected
                      ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                      : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-white/75 dark:hover:bg-[#352E28]'
                  }`}
                >
                  {t(filter.label, lang)}
                </button>
              );
            })}
          </div>

          {/* View Mode Switcher: Dish Guide vs Day-by-Day Stops */}
          <div
            role="tablist"
            aria-label={tr(lang, 'Culinary view mode', 'દૃશ્ય મોડ', 'व्यू मोड')}
            className="inline-flex self-start md:self-auto items-center gap-1 p-1 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B] shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'dishes'}
              onClick={() => setViewMode('dishes')}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] ${
                viewMode === 'dishes'
                  ? 'bg-white dark:bg-[#352E28] text-[#1D1A17] dark:text-[#F4EFE6]'
                  : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
              }`}
            >
              {tr(lang, 'Dish Tasting Guide', 'વાનગી માર્ગદર્શિકા', 'व्यंजन गाइड')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'schedule'}
              onClick={() => setViewMode('schedule')}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] ${
                viewMode === 'schedule'
                  ? 'bg-white dark:bg-[#352E28] text-[#1D1A17] dark:text-[#F4EFE6]'
                  : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
              }`}
            >
              {tr(lang, 'Day-by-Day Stops', 'દિવસ મુજબ સ્ટોપ્સ', 'दिन-वार पड़ाव')}
            </button>
          </div>
        </div>

        {/* 3A. Dish Tasting Guide View (Visual Plate Rail + Interactive Tasting Folio) */}
        {viewMode === 'dishes' && (
          <div className="mt-6 space-y-6">
            {/* Compact Plate Visual Selector Rail */}
            <div
              role="listbox"
              aria-label={tr(lang, 'Select a Kutchi dish', 'કચ્છી વાનગી પસંદ કરો', 'कच्छी व्यंजन चुनें')}
              className="flex sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-3 overflow-x-auto pb-1 sm:pb-0 snap-x snap-mandatory"
            >
              {filteredDelicacies.map((dish) => {
                const isActive = dish.id === activeDish.id;
                const isTasted = tastedIds.includes(dish.id);
                return (
                  <button
                    key={dish.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => setSelectedDishId(dish.id)}
                    className={`group snap-start shrink-0 w-[168px] sm:w-auto text-left rounded-xl overflow-hidden border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] ${
                      isActive
                        ? 'border-[#1D3557] dark:border-[#88B4EB] bg-white dark:bg-[#1B1815] ring-1 ring-[#1D3557] dark:ring-[#88B4EB]'
                        : 'border-[#E4DBCB] dark:border-[#302A24] bg-white/80 dark:bg-[#1B1815]/85 hover:bg-white dark:hover:bg-[#231F1B] hover:border-[#CBBFA8] dark:hover:border-[#4A4137]'
                    }`}
                  >
                    <div className="relative">
                      <DishPhoto dish={dish} lang={lang} className="aspect-[4/3]" compact />
                      {isTasted && (
                        <span
                          aria-label={tr(lang, 'Tasted', 'ચાખ્યું', 'चख लिया')}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#2E634D] text-[#FAF8F4] flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>

                    <div className="p-3">
                      <div className="flex items-center justify-between gap-1 text-[11px] font-mono-num tabular-nums text-[#6B6257] dark:text-[#A89E90]">
                        <span className={isActive ? 'text-[#9A3412] dark:text-[#F07C62] font-semibold' : ''}>
                          {dish.figureNumber}
                        </span>
                        <span className="truncate">{t(dish.courseLabel, lang)}</span>
                      </div>
                      <h3 className="mt-1 font-display text-[15px] font-semibold leading-snug text-[#1D1A17] dark:text-[#F4EFE6] line-clamp-1">
                        {t(dish.name, lang)}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#6B6257] dark:text-[#A89E90] truncate">
                        {t(dish.bestTime, lang)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Dish Editorial Tasting Folio (Balanced 2-Column Spread) */}
            <article
              key={activeDish.id}
              className="group bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              {/* Left: High-Res Dish Plate with Clean Bottom Scrim Metadata */}
              <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[460px]">
                <DishPhoto
                  dish={activeDish}
                  lang={lang}
                  className="aspect-[4/3] lg:aspect-auto lg:h-full"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3 text-[#FAF8F4]">
                  <div>
                    <p className="font-mono-num tabular-nums text-xs text-white/85">
                      {activeDish.figureNumber} · {t(activeDish.bestTime, lang)}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-white">
                      {t(activeDish.flavorProfile, lang)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Editorial Tasting Notes + Local Tip + Direct Route Eateries */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  {/* Folio Header Row: Metadata + Stepper + Tasted Button */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6257] dark:text-[#A89E90]">
                      <span className="font-medium text-[#9A3412] dark:text-[#F07C62]">
                        {t(activeDish.courseLabel, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num tabular-nums">
                        {tr(
                          lang,
                          `Best on Day ${activeDish.bestDays.join(', ')}`,
                          `દિવસ ${activeDish.bestDays.join(', ')} માટે ઉત્તમ`,
                          `दिन ${activeDish.bestDays.join(', ')} के लिए उत्तम`,
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {filteredDelicacies.length > 1 && (
                        <div className="inline-flex items-center border border-[#E4DBCB] dark:border-[#302A24] rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => handleStepDish(-1)}
                            aria-label={tr(lang, 'Previous dish', 'અગાઉની વાનગી', 'पिछला व्यंजन')}
                            className="p-2 text-[#463F37] dark:text-[#D5CCC0] hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <span className="px-2.5 text-xs font-mono-num tabular-nums text-[#5E564C] dark:text-[#B5AA9B] border-x border-[#E4DBCB] dark:border-[#302A24]">
                            {String(activeDishIndex + 1).padStart(2, '0')}/
                            {String(filteredDelicacies.length).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStepDish(1)}
                            aria-label={tr(lang, 'Next dish', 'આગળની વાનગી', 'अगला व्यंजन')}
                            className="p-2 text-[#463F37] dark:text-[#D5CCC0] hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleTasted(activeDish.id)}
                        aria-pressed={isSelectedTasted}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] ${
                          isSelectedTasted
                            ? 'bg-[#2E634D] text-[#FAF8F4]'
                            : 'border border-[#D8CDB9] dark:border-[#3A332B] text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isSelectedTasted
                            ? tr(lang, 'Tasted', 'ચાખ્યું', 'चख लिया')
                            : tr(lang, 'Mark Tasted', 'ચાખ્યું નોંધો', 'चखा मार्क करें')}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Dish Title & Subtitle */}
                  <h3 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] [text-wrap:balance]">
                    {t(activeDish.name, lang)}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#9A3412] dark:text-[#F07C62]">
                    {t(activeDish.localSubtitle, lang)}
                  </p>

                  {/* Story & Ordering Tip */}
                  <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-[#3E3832] dark:text-[#D5CCC0]">
                    {t(activeDish.story, lang)}
                  </p>

                  <p className="mt-4 pt-3.5 border-t border-[#EFE9DD] dark:border-[#302A24] max-w-prose text-xs sm:text-[13px] text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                    <span className="font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                      {tr(lang, 'How to order: ', 'ઓર્ડર ટિપ: ', 'ऑर्डर टिप: ')}
                    </span>
                    {t(activeDish.orderingTip, lang)}
                  </p>
                </div>

                {/* Verified Stops for Selected Dish */}
                <div className="mt-6 pt-5 border-t border-[#E4DBCB] dark:border-[#302A24]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold tracking-wide text-[#6B6257] dark:text-[#A89E90]">
                      {tr(
                        lang,
                        'Where to Eat Along Your Route',
                        'રૂટ પર ખાવા માટે વિશ્વસનીય સ્થળો',
                        'मार्ग पर खाने के प्रामाणिक ठिकाने',
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setViewMode('schedule')}
                      className="text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      {tr(lang, 'See all days →', 'બધા દિવસો જુઓ →', 'सभी दिन देखें →')}
                    </button>
                  </div>

                  <div className="mt-2 divide-y divide-[#EFE9DD] dark:divide-[#302A24]">
                    {activeDishEateries.map((eatery) => (
                      <EateryActionRow
                        key={eatery.id}
                        eatery={eatery}
                        lang={lang}
                        onJumpToDay={onJumpToDay}
                        onNavigateInApp={onNavigateInApp}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </article>
          </div>
        )}

        {/* 3B. Day-by-Day Chronological Route Schedule View */}
        {viewMode === 'schedule' && (
          <div className="mt-6 bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] rounded-xl divide-y divide-[#E4DBCB] dark:divide-[#302A24]">
            {groupedScheduleByDay.map(([dayNumber, entries]) => (
              <div
                key={dayNumber}
                className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start"
              >
                {/* Left Column: Day Anchor */}
                <div className="lg:col-span-3 flex lg:flex-col items-baseline lg:items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onJumpToDay(dayNumber)}
                      className="font-display text-xl font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      {tr(lang, `Day ${dayNumber}`, `દિવસ ${dayNumber}`, `दिन ${dayNumber}`)}
                    </button>
                    <p className="mt-0.5 text-xs text-[#6B6257] dark:text-[#A89E90]">
                      {getDaySubtitle(dayNumber, lang)}
                    </p>
                  </div>

                  <span className="font-mono-num tabular-nums text-xs text-[#847A6D] dark:text-[#9A9083]">
                    {tr(
                      lang,
                      `${entries.length} ${entries.length === 1 ? 'stop' : 'stops'}`,
                      `${entries.length} સ્થળ`,
                      `${entries.length} पड़ाव`,
                    )}
                  </span>
                </div>

                {/* Right Column: Clean Eatery Rows for that Day */}
                <div className="lg:col-span-9 divide-y divide-[#EFE9DD] dark:divide-[#302A24]">
                  {entries.map(({ eatery, dishName, dishId }) => {
                    const isDishTasted = tastedIds.includes(dishId);
                    return (
                      <div key={eatery.id} className="first:[&>div]:pt-0">
                        <div className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                                {t(eatery.name, lang)}
                              </span>
                              <span className="text-xs text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-xs font-medium text-[#9A3412] dark:text-[#F07C62]">
                                {t(eatery.town, lang)}
                              </span>
                            </div>

                            <p className="mt-0.5 text-xs sm:text-[13px] text-[#463F37] dark:text-[#D5CCC0]">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDishId(dishId);
                                  setViewMode('dishes');
                                }}
                                className="font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:underline underline-offset-4 cursor-pointer"
                              >
                                {t(dishName, lang)}
                              </button>
                              <span className="text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">
                                {' '}
                                —{' '}
                              </span>
                              <span>{t(eatery.specialty, lang)}</span>
                            </p>

                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6257] dark:text-[#A89E90]">
                              <span>{t(eatery.landmark, lang)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{t(eatery.timing, lang)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num tabular-nums font-medium text-[#463F37] dark:text-[#D5CCC0]">
                                {eatery.priceHint.replace('/ pack', tr(lang, '/ pack', '/ પેક', '/ पैक'))}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleTasted(dishId)}
                              aria-pressed={isDishTasted}
                              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isDishTasted
                                  ? 'bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5]'
                                  : 'text-[#6B6257] dark:text-[#A89E90] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B]'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isDishTasted
                                  ? tr(lang, 'Tasted', 'ચાખ્યું', 'चख लिया')
                                  : tr(lang, 'Tasted?', 'ચાખ્યું?', 'चखा?')}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onNavigateInApp({
                                  mode: 'point',
                                  dayNumber: eatery.dayNumber,
                                  destinationQuery: eatery.mapsQuery,
                                  destinationLabel: `${t(eatery.name, lang)} (${t(eatery.town, lang)})`,
                                  preferGpsOrigin: true,
                                  nonce: Date.now(),
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] hover:bg-[#2E634D] dark:hover:bg-[#2E634D] hover:text-[#FAF8F4] dark:hover:text-[#FAF8F4] hover:border-[#2E634D] dark:hover:border-[#2E634D] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB]"
                            >
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{tr(lang, 'Navigate', 'નેવિગેટ', 'नेविगेट')}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
