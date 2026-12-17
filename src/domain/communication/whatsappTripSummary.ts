import { UI_COPY, t, tr } from '../../data/tripData';
import type { CrossedStopRecord, Lang, TripDay } from '../../types/trip';

/** Builds the localized 6-day WhatsApp master summary string from trip itinerary and progress. */
export function buildWhatsAppMasterSummary(
  lang: Lang,
  tripDays: ReadonlyArray<TripDay>,
  crossedStops: Readonly<Record<string, CrossedStopRecord>>,
): string {
  const header = tr(
    lang,
    'KUTCH YATRA — Master 6-Day Family Road Trip (19–24 Dec 2026)',
    'કચ્છ યાત્રા — માસ્ટર ૬-દિવસનો પરિવાર રોડ પ્રવાસ (૧૯–૨૪ ડિસે. ૨૦૨૬)',
    'कच्छ यात्रा — मास्टर 6-दिवसीय पारिवारिक रोड ट्रिप (19–24 दिसंबर 2026)',
  );

  const crossedWord = tr(lang, 'crossed', 'પૂર્ણ', 'पूर्ण');
  const routeLbl = tr(lang, 'Route', 'રૂટ', 'रूट');
  const stayLbl = tr(lang, 'Stay', 'રોકાણ', 'रात्रि विश्राम');

  const lines = tripDays.map((d) => {
    const crossedCount = d.stops.filter((s) => Boolean(crossedStops[s.id])).length;
    return `${t(d.dateShort, lang)} — ${t(d.title, lang)} (~${d.totalKm} km · ~${d.pureDriveHours} hrs · ${crossedCount}/${d.stops.length} ${crossedWord})\n  ${routeLbl}: ${t(d.routeSummary, lang)}\n  ${stayLbl}: ${t(d.stayBase, lang)}`;
  });

  return `${header}\n\n${lines.join('\n\n')}\n\n${t(UI_COPY.footer.blessing, lang)}`;
}
