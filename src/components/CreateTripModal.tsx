import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Compass, MapPin, Trash2, Users, X } from 'lucide-react';
import { tr } from '../data/tripData';
import {
  computeEndDateFromStart,
  KUTCH_TRIP_ID,
  TRIP_TEMPLATE_OPTIONS,
} from '../data/tripPresets';
import type { CreateTripInput } from '../context/FirebaseContext';
import type { Lang, TripMeta, TripPresetKind, TripStatus } from '../types/trip';

interface CreateTripModalProps {
  lang: Lang;
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialMeta?: TripMeta;
  onClose: () => void;
  onCreateTrip: (input: CreateTripInput, alsoPostToUpcoming: boolean) => Promise<void>;
  onUpdateTrip: (tripId: string, updates: Partial<TripMeta>) => Promise<void>;
  onDeleteTrip?: (tripId: string) => Promise<void>;
}

export function CreateTripModal({
  lang,
  isOpen,
  mode,
  initialMeta,
  onClose,
  onCreateTrip,
  onUpdateTrip,
  onDeleteTrip,
}: CreateTripModalProps) {
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [origin, setOrigin] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dayCount, setDayCount] = useState(4);
  const [status, setStatus] = useState<TripStatus>('planning');
  const [preset, setPreset] = useState<TripPresetKind>('blank');
  const [crewSummary, setCrewSummary] = useState('');
  const [alsoPost, setAlsoPost] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialMeta) {
      setTitle(initialMeta.title);
      setDestination(initialMeta.destination);
      setOrigin(initialMeta.origin);
      setStartDate(initialMeta.startDate || '');
      setStatus(initialMeta.status);
      setPreset(initialMeta.preset);
      setCrewSummary(initialMeta.crewSummary || '');
      setAlsoPost(false);
    } else {
      const nextMonth = new Date();
      nextMonth.setDate(nextMonth.getDate() + 14);
      setTitle('');
      setDestination('');
      setOrigin('');
      setStartDate(nextMonth.toISOString().slice(0, 10));
      setDayCount(3);
      setStatus('planning');
      setPreset('blank');
      setCrewSummary('Family & Friends');
      setAlsoPost(true);
    }
  }, [initialMeta, isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const applyTemplate = (optPreset: TripPresetKind) => {
    setPreset(optPreset);
    const tpl = TRIP_TEMPLATE_OPTIONS.find((o) => o.preset === optPreset);
    if (!tpl) return;
    setDayCount(tpl.defaultDays);
    if (tpl.suggestedDestination && !destination.trim()) {
      setDestination(tpl.suggestedDestination);
      setTitle(`${tpl.suggestedDestination} — ${tpl.defaultDays}-Day Trip`);
    }
    if (tpl.suggestedOrigin && !origin.trim()) {
      setOrigin(tpl.suggestedOrigin);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanDest = destination.trim() || 'Custom Destination';
    const cleanTitle = title.trim() || `${cleanDest} Trip`;
    setBusy(true);
    try {
      if (mode === 'edit' && initialMeta) {
        await onUpdateTrip(initialMeta.id, {
          title: cleanTitle,
          destination: cleanDest,
          origin: origin.trim() || initialMeta.origin,
          startDate,
          status,
          crewSummary: crewSummary.trim() || 'Travel Crew',
        });
      } else {
        const endDate = computeEndDateFromStart(startDate, dayCount);
        await onCreateTrip(
          {
            title: cleanTitle,
            destination: cleanDest,
            origin: origin.trim() || 'Home Base',
            startDate,
            endDate,
            dayCount,
            status,
            preset,
            crewSummary: crewSummary.trim() || 'Travel Crew',
          },
          alsoPost,
        );
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const canDelete = mode === 'edit' && initialMeta && initialMeta.id !== KUTCH_TRIP_ID && onDeleteTrip;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'edit'
          ? tr(lang, 'Edit Trip Details', 'પ્રવાસ વિગતો બદલો', 'यात्रा विवरण संपादित करें')
          : tr(lang, 'Plan a Future Trip', 'નવો ભવિષ્યનો પ્રવાસ બનાવો', 'नई यात्रा योजना बनाएँ')
      }
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] shadow-2xl overflow-hidden my-auto"
      >
        <div className="px-5 py-4 border-b border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3EC] dark:bg-[#2F1B15] text-[#C4452B] flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {mode === 'edit'
                  ? tr(lang, 'Update Chapter Details', 'ચેપ્ટર વિગતો અપડેટ કરો', 'अध्याय विवरण अपडेट करें')
                  : tr(lang, 'Plan a New Trip Chapter', 'નવો પ્રવાસ અને ચેપ્ટર પ્લાન કરો', 'नया यात्रा अध्याय प्लान करें')}
              </h3>
              <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                {mode === 'edit'
                  ? tr(lang, 'Rename chapter, adjust dates, or mark trip completed.', 'શીર્ષક, તારીખ કે સ્થિતિ બદલો.', 'अध्याय नाम, तिथि या स्थिति बदलें।')
                  : tr(lang, 'New upcoming trips appear as Chapter Loading until completed.', 'નવો પ્રવાસ પૂર્ણ થાય ત્યાં સુધી ચેપ્ટર લોડિંગ તરીકે દેખાશે.', 'पूर्ण होने तक यह आगामी यात्रा चैप्टर लोडिंग के रूप में दिखेगी।')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Close modal', 'બંધ કરો', 'बंद करें')}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#F2ECE1] dark:hover:bg-[#29241F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {mode === 'create' && (
            <div>
              <p className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-2">
                {tr(lang, 'Starter Style', 'ટેમ્પલેટ પસંદ કરો', 'यात्रा टेम्पलेट चुनें')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TRIP_TEMPLATE_OPTIONS.map((opt) => {
                  const active = preset === opt.preset;
                  return (
                    <button
                      key={opt.preset}
                      type="button"
                      onClick={() => applyTemplate(opt.preset)}
                      className={`text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#C4452B] bg-[#FEF3EC] dark:bg-[#2F1B15] text-[#1D1A17] dark:text-[#F4EFE6]'
                          : 'border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:border-[#C7B9A2]'
                      }`}
                    >
                      <div className="text-xs font-semibold leading-snug">{opt.label}</div>
                      <div className="text-[11px] opacity-80 mt-0.5">{opt.defaultDays} days</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="trip-title-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                {tr(lang, 'Trip Title', 'પ્રવાસનું નામ', 'यात्रा का शीर्षक')}
              </label>
              <input
                id="trip-title-input"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr(lang, 'e.g. Udaipur & Kumbhalgarh Monsoon Escape', 'દા.ત. ઉદયપુર રોડ ટ્રિપ', 'उदा. उदयपुर और कुंभलगढ़ रोड ट्रिप')}
                className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
              />
            </div>

            <div>
              <label htmlFor="trip-origin-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#2E634D]" />
                  {tr(lang, 'Origin / Starting City', 'શરૂઆતનું શહેર', 'प्रस्थान शहर')}
                </span>
              </label>
              <input
                id="trip-origin-input"
                type="text"
                maxLength={120}
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Ahmedabad / Pune / Delhi"
                className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
              />
            </div>

            <div>
              <label htmlFor="trip-dest-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C4452B]" />
                  {tr(lang, 'Destination Region', 'મુખ્ય સ્થળ', 'मुख्य गंतव्य')}
                </span>
              </label>
              <input
                id="trip-dest-input"
                type="text"
                required
                maxLength={120}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Udaipur, Rajasthan / Goa / Manali"
                className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
              />
            </div>

            <div>
              <label htmlFor="trip-start-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB]" />
                  {tr(lang, 'Start Date', 'શરૂઆતની તારીખ', 'प्रारंभ तिथि')}
                </span>
              </label>
              <input
                id="trip-start-input"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
              />
            </div>

            {mode === 'create' ? (
              <div>
                <label htmlFor="trip-days-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Trip Days (1–14)', 'પ્રવાસના દિવસો (૧–૧૪)', 'यात्रा के दिन (1–14)')}
                </label>
                <input
                  id="trip-days-input"
                  type="number"
                  min={1}
                  max={14}
                  value={dayCount}
                  onChange={(e) => setDayCount(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="trip-status-select" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Trip Status', 'સ્થિતિ', 'स्थिति')}
                </label>
                <select
                  id="trip-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TripStatus)}
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
                >
                  <option value="planning">Planning (Chapter Loading)</option>
                  <option value="active">Active (On the Road · Chapter Loading)</option>
                  <option value="completed">Completed (Published Chapter)</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="trip-crew-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#847A6D]" />
                  {tr(lang, 'Travelers & Transport', 'સાથીઓ અને વાહન', 'यात्री और वाहन')}
                </span>
              </label>
              <input
                id="trip-crew-input"
                type="text"
                maxLength={120}
                value={crewSummary}
                onChange={(e) => setCrewSummary(e.target.value)}
                placeholder="4 Friends · SUV / 5-Member Family"
                className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557]"
              />
            </div>
          </div>

          {mode === 'create' && (
            <label className="flex items-start gap-2.5 rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoPost}
                onChange={(e) => setAlsoPost(e.target.checked)}
                className="mt-0.5 rounded border-[#D8CDB9]"
              />
              <span className="text-xs text-[#3F3A34] dark:text-[#D5CBBF]">
                <strong className="font-semibold block text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(lang, 'Post to Upcoming Trips Board', 'આગામી પ્રવાસ બોર્ડ પર પોસ્ટ કરો', 'आगामी यात्रा बोर्ड पर पोस्ट करें')}
                </strong>
                {tr(
                  lang,
                  'Share what we are planning so family or friends can RSVP Going or Interested.',
                  'અમે જે આયોજન કરી રહ્યા છીએ તે પરિવાર અને મિત્રો સાથે શેર કરો.',
                  'हम क्या प्लान कर रहे हैं यह परिवार और दोस्तों के साथ शेयर करें ताकि वे जुड़ सकें।',
                )}
              </span>
            </label>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            {canDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (!initialMeta || !onDeleteTrip) return;
                  setBusy(true);
                  try {
                    await onDeleteTrip(initialMeta.id);
                    onClose();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8B7A9] dark:border-[#5B2E26] text-xs font-semibold text-[#A23620] dark:text-[#F39B87] hover:bg-[#FDF3EF] dark:hover:bg-[#2E1814] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Delete Trip', 'પ્રવાસ કાઢી નાખો', 'यात्रा हटाएँ')}</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] cursor-pointer"
              >
                {tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] disabled:opacity-50 cursor-pointer"
              >
                {busy
                  ? '...'
                  : mode === 'edit'
                    ? tr(lang, 'Save Changes', 'ફેરફાર સાચવો', 'परिवर्तन सहेजें')
                    : tr(lang, 'Start Loading Chapter', 'ચેપ્ટર શરૂ કરો', 'अध्याय शुरू करें')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
