import { KUTCH_TRIP_ID } from '../data/tripPresets';
import { t, tr } from '../data/tripData';
import { downloadTextFile } from '../infrastructure/browser/fileDownload';
import type { CrossedStopRecord, DriverId, Lang, ToddlerRoutineConfig, TripDay, TripMeta, VehicleProfile } from '../types/trip';
import { formatMinutes12h, parse24hMinutes } from './toddlerRoutineSync';

export function isDevPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.startsWith('ais-dev-');
}

export function getShareableGrandparentsUrl(): string {
  if (typeof window === 'undefined') return '/?view=grandparents';
  const { protocol, host } = window.location;
  const publicHost = host.startsWith('ais-dev-') ? `ais-pre-${host.slice('ais-dev-'.length)}` : host;
  return `${protocol}//${publicHost}/?view=grandparents`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadGrandparentsOfflineHtml(params: {
  lang: Lang;
  tripDays: TripDay[];
  crossedStops: Record<string, CrossedStopRecord>;
  driverByStop: Record<string, DriverId>;
  dayNotes: Record<number, string>;
  activeVehicle: VehicleProfile;
  toddlerRoutine: ToddlerRoutineConfig;
  tripMeta?: TripMeta;
}) {
  const { lang, tripDays, crossedStops, driverByStop, dayNotes, activeVehicle, toddlerRoutine, tripMeta } = params;
  const isKutch = !tripMeta || tripMeta.id === KUTCH_TRIP_ID;

  const title = isKutch
    ? tr(
        lang,
        'Kutch Yatra — Grandparents Simple Guide (19–24 Dec 2026)',
        'કચ્છ યાત્રા — વડીલો માટે સરળ પ્રવાસ માર્ગદર્શિકા (૧૯–૨૪ ડિસે. ૨૦૨૬)',
        'कच्छ यात्रा — बड़ों के लिए सरल यात्रा गाइड (19–24 दिसंबर 2026)',
      )
    : `${tripMeta.title} — ${tr(lang, 'Simple Family Guide', 'પરિવાર માટે સરળ માર્ગદર્શિકા', 'सरल पारिवारिक गाइड')}`;

  const napStartMin = parse24hMinutes(toddlerRoutine.napStartTime);
  const napWindow = `${formatMinutes12h(napStartMin)} – ${formatMinutes12h(napStartMin + toddlerRoutine.napDurationMin)}`;

  const daysHtml = tripDays
    .map((day) => {
      const note = dayNotes[day.dayNumber]?.trim();
      const stopsHtml = day.stops
        .map((stop, idx) => {
          const isCrossed = Boolean(crossedStops[stop.id]);
          const driver = stop.defaultDriver ? driverByStop[stop.id] ?? stop.defaultDriver : null;
          const driverText =
            driver === 'me'
              ? tr(lang, 'Driver: Son-in-law', 'ડ્રાઇવર: જમાઈ', 'ड्राइवर: दामाद')
              : driver === 'fil'
                ? tr(lang, 'Driver: Papa (FIL)', 'ડ્રાઇવર: પપ્પા', 'ड्राइवर: पापाजी')
                : '';
          const tip = stop.elderTip || stop.toddlerTip;
          const mapsUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(stop.mapsQuery)}`;

          return `
            <div class="stop ${isCrossed ? 'crossed' : ''}">
              <div class="stop-meta">
                <span class="time-pill">${String(idx + 1).padStart(2, '0')}. ${escapeHtml(stop.time)}</span>
                <span class="dur">${escapeHtml(t(stop.durationLabel, lang))}</span>
                ${isCrossed ? `<span class="done-pill">✓ ${escapeHtml(tr(lang, 'Done', 'પૂર્ણ', 'पूर्ण'))}</span>` : ''}
              </div>
              <h3>${escapeHtml(t(stop.title, lang))}</h3>
              <p class="sub">${escapeHtml(t(stop.subtitle, lang))}</p>
              ${tip ? `<p class="tip">☀ ${escapeHtml(t(tip, lang))}</p>` : ''}
              <div class="stop-foot">
                ${driverText ? `<span class="driver">${escapeHtml(driverText)}</span>` : ''}
                <a class="map-link" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(tr(lang, 'Open in OpenStreetMap', 'OpenStreetMap માં ખોલો', 'OpenStreetMap में खोलें'))} ↗</a>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <section class="day-card">
          <div class="day-head">
            <div>
              <div class="day-date">${escapeHtml(t(day.dateFull, lang))}</div>
              <h2>${escapeHtml(t(day.title, lang))}</h2>
              <p class="route">${escapeHtml(t(day.routeSummary, lang))}</p>
            </div>
            <div class="stay-box">
              <div class="stay-label">${escapeHtml(tr(lang, "Tonight's Stay", 'આજનું રોકાણ', 'आज का विश्राम'))}</div>
              <div class="stay-val">${escapeHtml(t(day.stayBase, lang))}</div>
              <div class="stay-meta">${day.totalKm} km · ~${day.pureDriveHours} hrs</div>
            </div>
          </div>
          ${note ? `<div class="note-box"><strong>${escapeHtml(tr(lang, 'Family Note:', 'પરિવાર નોંધ:', 'परिवार नोट:'))}</strong> ${escapeHtml(note)}</div>` : ''}
          <div class="stops">${stopsHtml}</div>
        </section>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #FAF8F4;
      color: #1D1A17;
      line-height: 1.55;
      padding: 20px 14px 48px;
    }
    .wrap { max-width: 780px; margin: 0 auto; }
    header {
      background: #fff;
      border: 1px solid #E4DBCB;
      border-radius: 20px;
      padding: 22px;
      margin-bottom: 20px;
    }
    .kicker { font-size: 13px; font-weight: 700; color: #2E634D; text-transform: uppercase; letter-spacing: 0.06em; }
    h1 { font-size: 26px; color: #1D3557; margin-top: 6px; }
    .summary { font-size: 16px; color: #4F473E; margin-top: 8px; }
    .routine {
      margin-top: 14px;
      background: #FDF9F1;
      border: 1px solid #ECE0CA;
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 15px;
      color: #3F3A34;
    }
    .day-card {
      background: #fff;
      border: 1px solid #DFD2BA;
      border-radius: 22px;
      padding: 20px;
      margin-bottom: 22px;
    }
    .day-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 14px; border-bottom: 1px solid #EFE8DA; padding-bottom: 14px; margin-bottom: 14px; }
    .day-date { font-size: 14px; font-weight: 700; color: #C4452B; }
    h2 { font-size: 22px; color: #1D1A17; margin-top: 3px; }
    .route { font-size: 15px; color: #4F473E; margin-top: 6px; max-width: 460px; }
    .stay-box { background: #FAF8F4; border: 1px solid #E4DBCB; border-radius: 14px; padding: 10px 14px; min-width: 210px; }
    .stay-label { font-size: 12px; font-weight: 700; color: #1D3557; text-transform: uppercase; }
    .stay-val { font-size: 16px; font-weight: 700; color: #1D1A17; margin-top: 3px; }
    .stay-meta { font-size: 13px; color: #5E564C; margin-top: 2px; }
    .note-box { background: #EEF5F1; border: 1px solid #CBE0D4; border-radius: 12px; padding: 10px 14px; font-size: 15px; margin-bottom: 14px; }
    .stops { display: grid; gap: 12px; }
    .stop { border: 1px solid #E4DBCB; border-radius: 16px; padding: 15px; background: #FFFDF9; }
    .stop.crossed { background: #F3F8F5; border-color: #9EC5B2; }
    .stop-meta { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 6px; font-size: 14px; }
    .time-pill { background: #EAEFF5; color: #1D3557; font-weight: 700; padding: 3px 9px; border-radius: 8px; }
    .dur { color: #665E54; font-weight: 600; }
    .done-pill { background: #E3F1EA; color: #2E634D; font-weight: 700; padding: 3px 9px; border-radius: 8px; }
    h3 { font-size: 18px; color: #1D1A17; }
    .sub { font-size: 15px; color: #4F473E; margin-top: 4px; }
    .tip { margin-top: 8px; background: #FAF8F4; border: 1px solid #EAE1D0; border-radius: 10px; padding: 8px 12px; font-size: 15px; color: #3F3A34; }
    .stop-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-top: 10px; font-size: 14px; }
    .driver { color: #1D3557; font-weight: 600; }
    .map-link { color: #1D3557; font-weight: 700; text-decoration: none; border: 1px solid #D8CDB9; padding: 5px 10px; border-radius: 8px; background: #FAF8F4; }
    @media print { body { background: #fff; padding: 0; } .day-card { break-inside: avoid; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="kicker">${escapeHtml(
        isKutch
          ? tr(lang, 'Offline Grandparents Guide · 19–24 Dec 2026', 'ઓફલાઇન વડીલ માર્ગદર્શિકા · ૧૯–૨૪ ડિસે. ૨૦૨૬', 'ऑफ़लाइन सरल यात्रा गाइड · 19–24 दिसंबर 2026')
          : `${tr(lang, 'Offline Trip Guide', 'ઓફલાઇન પ્રવાસ માર્ગદર્શિકા', 'ऑफ़लाइन यात्रा गाइड')} · ${tripMeta?.destination || ''}`,
      )}</div>
      <h1>${escapeHtml(title)}</h1>
      <p class="summary">${escapeHtml(activeVehicle.name)} · ${escapeHtml(tr(lang, 'Works offline anywhere without internet.', 'નેટવર્ક વગર પણ આરામથી વાપરી શકાય છે.', 'बिना इंटरनेट के भी आसानी से खुलता है।'))}</p>
      ${toddlerRoutine.enabled ? `<div class="routine"><strong>${escapeHtml(tr(lang, 'Daily Comfort Routine:', 'દૈનિક આરામ રૂટિન:', 'दैनिक सुविधा रूटीन:'))}</strong> ${escapeHtml(tr(lang, `Milk ${formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))} · Lunch ${formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))} · Nap ${napWindow}`, `દૂધ ${formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))} · ભોજન ${formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))} · ઊંઘ ${napWindow}`, `दूध ${formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))} · लंच ${formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))} · झपकी ${napWindow}`))}</div>` : ''}
    </header>
    ${daysHtml}
  </div>
</body>
</html>`;

  const slug = isKutch ? 'kutch-yatra' : (tripMeta?.id || 'trip').replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
  downloadTextFile(
    html,
    `${slug}-grandparents-guide-${lang}.html`,
    'text/html;charset=utf-8',
  );
}
