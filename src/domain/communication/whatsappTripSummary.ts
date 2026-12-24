import { KUTCH_TRIP_ID } from '../../data/tripPresets';
import { UI_COPY, t, tr } from '../../data/tripData';
import type { CrossedStopRecord, Lang, TripDay, TripMeta } from '../../types/trip';

/** Builds the localized WhatsApp master summary string from trip itinerary and progress. */
export function buildWhatsAppMasterSummary(
  lang: Lang,
  tripDays: ReadonlyArray<TripDay>,
  crossedStops: Readonly<Record<string, CrossedStopRecord>>,
  tripMeta?: TripMeta,
): string {
  const isKutch = !tripMeta || tripMeta.id === KUTCH_TRIP_ID;
  const header = isKutch
    ? tr(
        lang,
        'KUTCH YATRA — Master 6-Day Family Road Trip (19–24 Dec 2026)',
        'કચ્છ યાત્રા — માસ્ટર ૬-દિવસનો પરિવાર રોડ પ્રવાસ (૧૯–૨૪ ડિસે. ૨૦૨૬)',
        'कच्छ यात्रा — मास्टर 6-दिवसीय पारिवारिक रोड ट्रिप (19–24 दिसंबर 2026)',
      )
    : `${tripMeta.title.toUpperCase()} — ${tripMeta.destination}${
        tripMeta.startDate ? ` (${tripMeta.startDate}${tripMeta.endDate ? ` → ${tripMeta.endDate}` : ''})` : ''
      }`;

  const crossedWord = tr(lang, 'crossed', 'પૂર્ણ', 'पूर्ण');
  const routeLbl = tr(lang, 'Route', 'રૂટ', 'रूट');
  const stayLbl = tr(lang, 'Stay', 'રોકાણ', 'रात्रि विश्राम');

  const lines = tripDays.map((d) => {
    const crossedCount = d.stops.filter((s) => Boolean(crossedStops[s.id])).length;
    return `${t(d.dateShort, lang)} — ${t(d.title, lang)} (~${d.totalKm} km · ~${d.pureDriveHours} hrs · ${crossedCount}/${d.stops.length} ${crossedWord})\n  ${routeLbl}: ${t(d.routeSummary, lang)}\n  ${stayLbl}: ${t(d.stayBase, lang)}`;
  });

  const footer = isKutch
    ? t(UI_COPY.footer.blessing, lang)
    : tr(lang, 'Safe travels & happy memories!', 'સુરક્ષિત અને આનંદદાયક પ્રવાસ!', 'सुरक्षित और सुखद यात्रा!');

  return `${header}\n\n${lines.join('\n\n')}\n\n${footer}`;
}
