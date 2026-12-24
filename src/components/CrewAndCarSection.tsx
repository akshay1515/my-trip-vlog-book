import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Expand, Fuel, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { CREW_MEMBERS, IMAGES, UI_COPY, t, tr } from '../data/tripData';
import {
  FUEL_TYPE_LABELS,
  getLocalizedLuggageNote,
  getLocalizedVehicleName,
  VEHICLE_PRESETS,
} from '../data/vehiclePresets';
import type { CrewRoleId, Lang, TripMeta, VehicleFuelType, VehicleProfile } from '../types/trip';
import { CaricatureAvatar } from './Caricatures';

interface CrewAndCarSectionProps {
  lang: Lang;
  activeVehicle: VehicleProfile;
  onSelectVehicle: (vehicle: VehicleProfile) => void;
  onResetVehicle: () => void;
  tripMeta?: TripMeta;
  dayCount?: number;
  isKutchTrip?: boolean;
}

export function CrewAndCarSection({
  lang,
  activeVehicle,
  onSelectVehicle,
  onResetVehicle,
  tripMeta,
  dayCount = 6,
  isKutchTrip = true,
}: CrewAndCarSectionProps) {
  const [selectedCrewId, setSelectedCrewId] = useState<CrewRoleId>('me');
  const [bannerFailed, setBannerFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState<VehicleProfile>(activeVehicle);

  const selectedMember = CREW_MEMBERS.find((m) => m.id === selectedCrewId) ?? CREW_MEMBERS[0];

  useEffect(() => {
    setDraftProfile(activeVehicle);
  }, [activeVehicle]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const handleSaveCustomProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = draftProfile.name.trim() || activeVehicle.name;
    onSelectVehicle({
      ...draftProfile,
      id: `custom-${cleanedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) || 'profile'}`,
      name: cleanedName,
      isCustom: true,
      defaultCngSharePct: draftProfile.fuelType === 'cng_petrol' ? draftProfile.defaultCngSharePct || 75 : 0,
    });
    setEditingProfile(false);
  };

  return (
    <section id="crew" className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#F5F0E6]/60 dark:bg-[#161412]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-6">
          <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
            {tr(lang, '07. Travelers & Transport', '૦૭. મુસાફરો અને વાહન', '07. यात्री व वाहन')}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
            {isKutchTrip
              ? t(UI_COPY.crew.heading, lang)
              : `${tripMeta?.crewSummary || tr(lang, 'Trip Crew', 'પ્રવાસ સાથીઓ', 'यात्रा दल')} & ${tr(lang, 'Vehicle Profile', 'વાહન પ્રોફાઇલ', 'वाहन प्रोफ़ाइल')}`}
          </h2>
          <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
            {isKutchTrip
              ? t(UI_COPY.crew.subheading, lang)
              : tr(
                  lang,
                  `Customize your fuel/range setup for this ${dayCount}-day trip to ${tripMeta?.destination || 'your destination'}.`,
                  `${tripMeta?.destination || 'આ સ્થળ'} ના ${dayCount}-દિવસીય પ્રવાસ માટે વાહન અને ઇંધણની માહિતી સેટ કરો.`,
                  `${tripMeta?.destination || 'इस गंतव्य'} की ${dayCount}-दिवसीय यात्रा के लिए वाहन और ईंधन विवरण सेट करें।`,
                )}
          </p>
        </div>
      </div>

      {/* Full-Width Family Journey Portrait Showcase (Kutch Flagship Only) */}
      {isKutchTrip && !bannerFailed && (
        <div className="relative w-full overflow-hidden bg-[#12100E] border-y border-[#E4DBCB] dark:border-[#302A24] mb-8">
          <div className="relative w-full max-w-[1600px] mx-auto">
            <img
              src={IMAGES.familyCaricatureBanner}
              alt={tr(
                lang,
                'Custom illustrated portrait of the family along Kutch Road to Heaven at sunset',
                'રોડ ટુ હેવન સૂર્યાસ્ત સમયે પરિવારના તમામ સભ્યોનું કેરીકેચર ચિત્ર',
                'रोड टू हेवन सूर्यास्त के समय पूरे परिवार का विशेष कैरिकेचर चित्र',
              )}
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-auto max-h-[82vh] mx-auto object-contain block"
            />
          </div>

          <div className="relative bg-[#161412] border-t border-white/10 md:border-t-0 md:bg-transparent md:bg-gradient-to-t md:from-black/82 md:via-black/42 md:to-transparent md:absolute md:inset-x-0 md:bottom-0">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 md:py-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm sm:text-base font-semibold text-[#FAF8F4]">
                  {tr(
                    lang,
                    'The Kutch Yatra Crew · Road to Heaven Edition',
                    'કચ્છ યાત્રા પરિવાર · રોડ ટુ હેવન આવૃત્તિ',
                    'कच्छ यात्रा परिवार · रोड टू हेवन संस्करण',
                  )}
                </p>
                <p className="text-xs sm:text-sm text-[#E4DBCB] mt-0.5">
                  {tr(
                    lang,
                    '5 family travelers, 2 drivers sharing the highway, and 6 unforgettable days across Kutch',
                    '૫ પરિવારના સભ્યો, ૨ ડ્રાઇવર ફેરબદલ અને કચ્છના ૬ અવિસ્મરણીય દિવસો',
                    '5 परिवार के यात्री, 2 ड्राइवर रोटेशन में और कच्छ के 6 अविस्मरणीय दिन',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={tr(lang, 'View full family portrait', 'પૂર્ણ પરિવાર ચિત્ર જુઓ', 'पूरा पारिवारिक चित्र देखें')}
                className="p-2.5 rounded-lg bg-white/10 md:bg-black/50 text-white hover:bg-white/20 md:hover:bg-black/75 transition-colors shrink-0 cursor-pointer"
              >
                <Expand className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {isKutchTrip && (
          <>
            {/* 5-Member Interactive Collectible Caricature Sticker Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 lg:gap-4 mb-6">
              {CREW_MEMBERS.map((member, idx) => {
                const isSelected = member.id === selectedCrewId;
                const stickerTilts = [-2.2, 1.8, 0, -1.8, 2.2];
                const cardTint: Record<CrewRoleId, string> = {
                  me: 'from-[#EAEFF5]/80 to-white dark:from-[#1E2E42]/55 dark:to-[#1B1815]',
                  wife: 'from-[#FBECE8]/85 to-white dark:from-[#2E1814]/55 dark:to-[#1B1815]',
                  toddler: 'from-[#FDF3DF]/95 to-white dark:from-[#2B2112]/60 dark:to-[#1B1815]',
                  fil: 'from-[#EAF2EE]/85 to-white dark:from-[#162921]/55 dark:to-[#1B1815]',
                  mil: 'from-[#F4EDE8]/90 to-white dark:from-[#28211C]/65 dark:to-[#1B1815]',
                };

                return (
                  <motion.button
                    key={member.id}
                    type="button"
                    data-crew-role={member.id}
                    onClick={() => setSelectedCrewId(member.id)}
                    whileHover={{ y: -4 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className={`text-left rounded-2xl border p-3.5 lg:p-4 transition-all cursor-pointer flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] bg-gradient-to-b ${
                      cardTint[member.id]
                    } ${
                      isSelected
                        ? 'border-[#1D3557] dark:border-[#88B4EB] shadow-[0_8px_22px_rgba(29,53,87,0.12)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-1 ring-[#1D3557]/20 dark:ring-[#88B4EB]/35'
                        : 'border-[#E4DBCB] dark:border-[#302A24] hover:border-[#C97D20]/60 dark:hover:border-[#F4B972]/50'
                    }`}
                  >
                    <CaricatureAvatar
                      role={member.id}
                      size={104}
                      animate
                      variant="sticker"
                      showCornerBadge
                      tilt={isSelected ? 0 : stickerTilts[idx % stickerTilts.length]}
                    />
                    <h3 className="mt-4 font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {t(member.name, lang)}
                    </h3>
                    <p className="mt-1 text-xs text-[#665E54] dark:text-[#A89E90] leading-snug">
                      {t(member.roleTitle, lang)}
                    </p>
                    <p className="mt-2 text-[11px] font-mono-num text-[#847A6D] dark:text-[#9A9083]">
                      {t(member.seatLabel, lang)}
                    </p>
                  </motion.button>
                );
              })}
            </div>

            {/* Selected Caricature Detail Strip */}
            <motion.div
              key={selectedMember.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6 mb-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-[0_6px_20px_rgba(29,26,23,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
            >
              <div className="md:col-span-4 flex items-center gap-4">
                <CaricatureAvatar
                  role={selectedMember.id}
                  size={96}
                  animate
                  variant="sticker"
                  showCornerBadge
                  tilt={-2}
                />
                <div>
                  <p className="text-xs text-[#847A6D] dark:text-[#9A9083] font-mono-num">{t(selectedMember.seatLabel, lang)}</p>
                  <h4 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {t(selectedMember.name, lang)}
                  </h4>
                  <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B] mt-0.5 leading-snug">
                    {t(selectedMember.tagline, lang)}
                  </p>
                </div>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 md:pt-0 md:pl-6 border-t md:border-t-0 md:border-l border-[#EAE2D3] dark:border-[#302A24]">
                <div>
                  <p className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1">
                    {t(UI_COPY.crew.superpower, lang)}
                  </p>
                  <p className="text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                    {t(selectedMember.superpower, lang)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] mb-1">
                    {t(UI_COPY.crew.comfortTip, lang)}
                  </p>
                  <p className="text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                    {t(selectedMember.roadTip, lang)}
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}

        {/* Journey Companions & Fuel Profile Setup */}
        <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EAE2D3] dark:border-[#302A24] p-4">
              <p className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {isKutchTrip
                  ? tr(lang, '3-Night Bhuj Base', '૩ રાત ભુજ બેઝ', '3 रात भुज बेस')
                  : `${tripMeta?.origin || 'Home'} → ${tripMeta?.destination || 'Trip'}`}
              </p>
              <p className="mt-1 text-xs text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                {isKutchTrip
                  ? tr(
                      lang,
                      'Unpack once from 19–22 Dec for relaxed day trips.',
                      '૧૯–૨૨ ડિસે. એક જ વાર અનપેક કરી નિરાંતે ફરો.',
                      '19–22 दिसंबर के लिए एक बार अनपैक करें और सुकून से घूमें।',
                    )
                  : `${tripMeta?.crewSummary || 'Travel Crew'}${tripMeta?.startDate ? ` · ${tripMeta.startDate}` : ''}`}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EAE2D3] dark:border-[#302A24] p-4">
              <p className="text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                {tr(lang, 'Scenic Highway Pace', 'આરામદાયક ગતિ', 'सुकून भरी रफ़्तार')}
              </p>
              <p className="mt-1 text-xs text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                {tr(
                  lang,
                  'Planned tea halts & golden-hour viewpoints every day.',
                  'દરરોજ ચા-નાસ્તાના બ્રેક અને સૂર્યાસ્તના સુંદર દૃશ્યો.',
                  'हर दिन चाय-नाश्ते के पड़ाव और सूर्यास्त के बेहतरीन नज़ारे।',
                )}
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#2E634D] dark:text-[#6EC29E] mb-1">
                  {t(FUEL_TYPE_LABELS[activeVehicle.fuelType], lang)} ·{' '}
                  {isKutchTrip
                    ? tr(lang, '6-Day Kutch Loop', '૬-દિવસનો કચ્છ રૂટ', '6-दिवसीय कच्छ रूट')
                    : `${dayCount}-${tr(lang, 'Day Route', 'દિવસીય રૂટ', 'दिवसीय रूट')}`}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {t(UI_COPY.crew.carTitle, lang)}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#665E54] dark:text-[#A89E90] leading-relaxed">
                  {tr(
                    lang,
                    'Choose your fuel & mileage profile below — your trip Fuel Calculator updates automatically.',
                    'નીચે તમારી ફ્યુઅલ અને માઇલેજ પ્રોફાઇલ પસંદ કરો — ફ્યુઅલ કેલ્ક્યુલેટર આપમેળે અપડેટ થશે.',
                    'नीचे अपनी ईंधन और माइलेज प्रोफ़ाइल चुनें — आपका ईंधन कैलकुलेटर अपने आप अपडेट हो जाएगा।',
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingProfile((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    editingProfile
                      ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                      : 'border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F2ECE1] dark:hover:bg-[#2C2722]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Customize Fuel Profile', 'ફ્યુઅલ પ્રોફાઇલ બદલો', 'ईंधन प्रोफ़ाइल बदलें')}</span>
                </button>
                {activeVehicle.id !== VEHICLE_PRESETS[0].id && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetVehicle();
                      setEditingProfile(false);
                    }}
                    title={tr(lang, 'Reset default fuel profile', 'મૂળ ફ્યુઅલ પ્રોફાઇલ પર પાછા જાઓ', 'डिफ़ॉल्ट ईंधन प्रोफ़ाइल पर वापस जाएँ')}
                    className="p-2 rounded-lg border border-[#E4DBCB] dark:border-[#302A24] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Fuel Profile Preset Selector */}
            <div>
              <p className="text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-2 inline-flex items-center gap-1.5">
                <Fuel className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB]" />
                <span>{tr(lang, 'Select Fuel & Range Preset', 'ફ્યુઅલ અને રેન્જ પ્રોફાઇલ પસંદ કરો', 'ईंधन और रेंज प्रीसेट चुनें')}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_PRESETS.map((preset) => {
                  const isActive = activeVehicle.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onSelectVehicle(preset);
                        setEditingProfile(false);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                          : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" />}
                      <span>{getLocalizedVehicleName(preset, lang)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Fuel Profile Editor Form */}
            {editingProfile ? (
              <form
                onSubmit={handleSaveCustomProfile}
                className="pt-4 border-t border-[#EAE2D3] dark:border-[#302A24] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="custom-prof-name"
                      className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1"
                    >
                      {tr(lang, 'Profile Label', 'પ્રોફાઇલ નામ', 'प्रोफ़ाइल नाम')}
                    </label>
                    <input
                      id="custom-prof-name"
                      type="text"
                      required
                      maxLength={80}
                      value={draftProfile.name}
                      onChange={(e) => setDraftProfile((p) => ({ ...p, name: e.target.value }))}
                      placeholder={tr(lang, 'e.g. Highway Touring Mix', 'દા.ત. હાઇવે ટૂરિંગ', 'उदा. हाईवे टूरिंग मिक्स')}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-prof-fuel"
                      className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1"
                    >
                      {tr(lang, 'Fuel Type', 'ફ્યુઅલ પ્રકાર', 'ईंधन प्रकार')}
                    </label>
                    <select
                      id="custom-prof-fuel"
                      value={draftProfile.fuelType}
                      onChange={(e) => {
                        const nextFuel = e.target.value as VehicleFuelType;
                        setDraftProfile((p) => ({
                          ...p,
                          fuelType: nextFuel,
                          cngMileage: nextFuel === 'cng_petrol' ? p.cngMileage || 23 : 0,
                          usableCngKg: nextFuel === 'cng_petrol' ? p.usableCngKg || 8.5 : 0,
                          liquidMileage: nextFuel === 'ev' ? 7.5 : p.liquidMileage < 8 ? 16 : p.liquidMileage,
                          defaultCngSharePct: nextFuel === 'cng_petrol' ? 75 : 0,
                        }));
                      }}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    >
                      {(['cng_petrol', 'petrol', 'diesel', 'ev'] as VehicleFuelType[]).map((ft) => (
                        <option key={ft} value={ft}>
                          {t(FUEL_TYPE_LABELS[ft], lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {draftProfile.fuelType === 'cng_petrol' && (
                    <div>
                      <label
                        htmlFor="custom-prof-cng-mil"
                        className="block text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] mb-1"
                      >
                        {tr(lang, 'CNG Mileage (km/kg)', 'CNG માઇલેજ (km/kg)', 'CNG माइलेज (किमी/किग्रा)')}
                      </label>
                      <input
                        id="custom-prof-cng-mil"
                        type="number"
                        min={10}
                        max={45}
                        step={0.5}
                        value={draftProfile.cngMileage}
                        onChange={(e) =>
                          setDraftProfile((p) => ({
                            ...p,
                            cngMileage: Number.parseFloat(e.target.value) || 22,
                          }))
                        }
                        className="w-full rounded-lg border border-[#CBE0D4] dark:border-[#29493B] bg-[#F4F8F5] dark:bg-[#162921] px-3 py-2 font-mono-num text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#2E634D] dark:focus:border-[#6EC29E]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="custom-prof-liq-mil"
                      className="block text-xs font-semibold text-[#9A5810] dark:text-[#F4B972] mb-1"
                    >
                      {draftProfile.fuelType === 'ev'
                        ? tr(lang, 'Efficiency (km/kWh)', 'ક્ષમતા (km/kWh)', 'दक्षता (किमी/kWh)')
                        : draftProfile.fuelType === 'diesel'
                          ? tr(lang, 'Diesel Mileage (km/L)', 'ડીઝલ માઇલેજ (km/L)', 'डीज़ल माइलेज (किमी/ली)')
                          : tr(lang, 'Petrol Mileage (km/L)', 'પેટ્રોલ માઇલેજ (km/L)', 'पेट्रोल माइलेज (किमी/ली)')}
                    </label>
                    <input
                      id="custom-prof-liq-mil"
                      type="number"
                      min={3}
                      max={40}
                      step={0.5}
                      value={draftProfile.liquidMileage}
                      onChange={(e) =>
                        setDraftProfile((p) => ({
                          ...p,
                          liquidMileage: Number.parseFloat(e.target.value) || 16,
                        }))
                      }
                      className="w-full rounded-lg border border-[#E5D3B3] dark:border-[#4D3B1D] bg-[#FDF8EE] dark:bg-[#2B2112] px-3 py-2 font-mono-num text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C97D20] dark:focus:border-[#F4B972]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-prof-tank"
                      className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1"
                    >
                      {draftProfile.fuelType === 'ev'
                        ? tr(lang, 'Battery Pack (kWh)', 'બેટરી (kWh)', 'बैटरी पैक (kWh)')
                        : tr(lang, 'Fuel Tank Capacity (L)', 'ફ્યુઅલ ટેન્ક (લિ.)', 'ईंधन टैंक क्षमता (ली)')}
                    </label>
                    <input
                      id="custom-prof-tank"
                      type="number"
                      min={10}
                      max={150}
                      value={draftProfile.tankCapacity}
                      onChange={(e) =>
                        setDraftProfile((p) => ({
                          ...p,
                          tankCapacity: Math.max(10, Number.parseInt(e.target.value, 10) || 37),
                        }))
                      }
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 font-mono-num text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-prof-note"
                    className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1"
                  >
                    {tr(lang, 'Packing & Comfort Note', 'સામાન અને આરામ નોંધ', 'सामान और आराम नोट')}
                  </label>
                  <input
                    id="custom-prof-note"
                    type="text"
                    maxLength={220}
                    value={draftProfile.luggageNote}
                    onChange={(e) => setDraftProfile((p) => ({ ...p, luggageNote: e.target.value }))}
                    className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
                  >
                    {tr(lang, 'Save Fuel Profile', 'પ્રોફાઇલ સાચવો', 'प्रोफ़ाइल सहेजें')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftProfile(activeVehicle);
                      setEditingProfile(false);
                    }}
                    className="px-4 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#302A24] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] cursor-pointer"
                  >
                    {tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-3 border-t border-[#EAE2D3] dark:border-[#302A24]">
                <div>
                  <dt className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                    {tr(lang, 'Mileage & Range Profile', 'માઇલેજ અને રેન્જ', 'माइलेज और रेंज')}
                  </dt>
                  <dd className="mt-1 text-sm font-mono-num text-[#3E3832] dark:text-[#D5CCC0]">
                    {activeVehicle.fuelType === 'cng_petrol'
                      ? `${activeVehicle.cngMileage} km/kg CNG · ${activeVehicle.liquidMileage} km/L Petrol`
                      : activeVehicle.fuelType === 'ev'
                        ? `${activeVehicle.liquidMileage} km/kWh · ~${Math.round(
                            activeVehicle.liquidMileage * activeVehicle.tankCapacity,
                          )} km real range`
                        : `${activeVehicle.liquidMileage} km/L ${t(FUEL_TYPE_LABELS[activeVehicle.fuelType], lang)} · ~${Math.round(
                            activeVehicle.liquidMileage * activeVehicle.tankCapacity,
                          )} km/tank`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                    {tr(lang, 'Fuel / Tank Capacity', 'ટેન્ક / બેટરી ક્ષમતા', 'टैंक / बैटरी क्षमता')}
                  </dt>
                  <dd className="mt-1 text-sm font-mono-num text-[#3E3832] dark:text-[#D5CCC0]">
                    {activeVehicle.fuelType === 'cng_petrol'
                      ? `~${activeVehicle.usableCngKg} kg usable CNG + ${activeVehicle.tankCapacity}L Petrol`
                      : activeVehicle.fuelType === 'ev'
                        ? `${activeVehicle.tankCapacity} kWh battery pack`
                        : `${activeVehicle.tankCapacity}L fuel tank`}
                  </dd>
                </div>
                <div className="sm:col-span-2 pt-3 border-t border-[#EFE8DA] dark:border-[#302A24]">
                  <dt className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                    {tr(lang, 'Luggage & Family Packing Strategy', 'સામાન અને પેકિંગ પ્લાન', 'सामान और पैकिंग रणनीति')}
                  </dt>
                  <dd className="mt-1 text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                    {getLocalizedLuggageNote(activeVehicle, lang) || t(UI_COPY.crew.carSubtitle, lang)}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>

      {/* Family Portrait Fullscreen Viewer */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full bg-[#1D1A17] rounded-2xl overflow-hidden border border-white/15"
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label={tr(lang, 'Close portrait viewer', 'ચિત્ર વ્યૂઅર બંધ કરો', 'पोर्ट्रेट व्यूअर बंद करें')}
                className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-black/60 text-white hover:bg-black/85 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={IMAGES.familyCaricatureBanner}
                alt={tr(
                  lang,
                  'Full family Kutch journey portrait illustration',
                  'કચ્છ યાત્રાના સંપૂર્ણ પરિવારનું ચિત્ર',
                  'कच्छ यात्रा के पूरे परिवार का चित्रण',
                )}
                referrerPolicy="no-referrer"
                className="w-full max-h-[80vh] object-contain bg-black"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
