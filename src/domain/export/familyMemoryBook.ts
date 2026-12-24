import { t, tr } from '../../data/tripData';
import type { TripExpenseSummary } from '../../application/hooks/useExpenses';
import { downloadTextFile } from '../../infrastructure/browser/fileDownload';
import type {
  CrossedStopRecord,
  GalleryMediaItem,
  JourneyStatus,
  JourneyWeatherSnapshot,
  Lang,
  TripDay,
  TripReviewItem,
  VehicleProfile,
} from '../../types/trip';
import { computeJourneyWeatherStats, formatLoggedTemp } from '../../utils/journeyWeatherLogger';

export interface FamilyMemoryBookOptions {
  bookTitle: string;
  dedication: string;
  includeStatsAndWeather: boolean;
  includeDayChapters: boolean;
  includePhotos: boolean;
  includeReviews: boolean;
}

export interface FamilyMemoryBookInput {
  lang: Lang;
  tripDays: TripDay[];
  crossedStops: Record<string, CrossedStopRecord>;
  dayNotes: Record<number, string>;
  dailyHighlights?: Record<number, string>;
  galleryItems: GalleryMediaItem[];
  reviews: TripReviewItem[];
  journeyStatus: JourneyStatus;
  weatherLog: JourneyWeatherSnapshot[];
  activeVehicle: VehicleProfile;
  estimatedKm: number;
  estimatedFuelSpend: number;
  expenseSummary?: TripExpenseSummary;
  expenseCount?: number;
  options: FamilyMemoryBookOptions;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolvePhotoUrlForHtml(url: string): string {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (typeof window !== 'undefined' && url.startsWith('/')) {
    return `${window.location.origin}${url}`;
  }
  return url;
}

export function buildFamilyMemoryBookHtml(input: FamilyMemoryBookInput): string {
  const {
    lang,
    tripDays,
    crossedStops,
    dayNotes,
    dailyHighlights,
    galleryItems,
    reviews,
    journeyStatus,
    weatherLog,
    activeVehicle,
    estimatedKm,
    estimatedFuelSpend,
    expenseSummary,
    expenseCount = 0,
    options,
  } = input;

  const totalStops = tripDays.reduce((sum, d) => sum + d.stops.length, 0);
  const crossedCount = tripDays.reduce(
    (sum, d) => sum + d.stops.filter((s) => Boolean(crossedStops[s.id])).length,
    0,
  );
  const photoItems = galleryItems.filter((g) => g.mediaType === 'photo');
  const weatherStats = computeJourneyWeatherStats(weatherLog, lang);
  const kmValue = journeyStatus.actualKm ?? estimatedKm;
  const fuelValue = journeyStatus.actualFuelSpend ?? Math.round(estimatedFuelSpend);

  const statsSection = options.includeStatsAndWeather
    ? `
      <section class="card stats-card">
        <h2>${escapeHtml(tr(lang, 'Journey Highlights & Milestones', 'પ્રવાસની મુખ્ય વિગતો અને આંકડા', 'यात्रा के मुख्य आँकड़े व पल'))}</h2>
        <div class="stat-grid">
          <div class="stat">
            <div class="stat-label">${escapeHtml(tr(lang, 'Distance Driven', 'કુલ અંતર', 'कुल दूरी'))}</div>
            <div class="stat-val">${kmValue.toLocaleString('en-IN')} km</div>
          </div>
          <div class="stat">
            <div class="stat-label">${escapeHtml(tr(lang, 'Stops Crossed', 'પૂર્ણ થયેલ સ્થળો', 'पूर्ण किए गए पड़ाव'))}</div>
            <div class="stat-val">${crossedCount} / ${totalStops}</div>
          </div>
          <div class="stat">
            <div class="stat-label">${escapeHtml(tr(lang, 'Photos & Stories', 'ફોટા અને રિવ્યુ', 'फ़ोटो और रिव्यू'))}</div>
            <div class="stat-val">${photoItems.length} · ${reviews.length}</div>
          </div>
          <div class="stat">
            <div class="stat-label">${escapeHtml(tr(lang, 'Vehicle & Fuel', 'વાહન અને ફ્યુઅલ', 'वाहन व ईंधन'))}</div>
            <div class="stat-val">₹${fuelValue.toLocaleString('en-IN')}</div>
          </div>
        </div>
        ${
          weatherStats.snapshotCount > 0 && weatherStats.coldest && weatherStats.warmest
            ? `<div class="weather-strip">
                <strong>${escapeHtml(tr(lang, 'Route Weather Logged:', 'નોંધાયેલ તાપમાન:', 'दर्ज मौसम:'))}</strong>
                ${escapeHtml(formatLoggedTemp(weatherStats.coldest.tempCelsius, 'C'))} (${escapeHtml(weatherStats.coldest.stopName)})
                → ${escapeHtml(formatLoggedTemp(weatherStats.warmest.tempCelsius, 'C'))} (${escapeHtml(weatherStats.warmest.stopName)})
                · ${weatherStats.snapshotCount} ${escapeHtml(tr(lang, 'checkpoints', 'નોંધો', 'चेकपॉइंट्स'))}
              </div>`
            : ''
        }
        ${
          journeyStatus.favoriteHighlight
            ? `<blockquote class="highlight-quote">“${escapeHtml(journeyStatus.favoriteHighlight)}”</blockquote>`
            : ''
        }
        ${
          expenseSummary && expenseCount > 0
            ? `<div class="weather-strip">
                <strong>${escapeHtml(tr(lang, 'Actual Logged Spend:', 'નોંધાયેલ કુલ ખર્ચ:', 'दर्ज कुल खर्च:'))}</strong>
                ₹${expenseSummary.totalSpend.toLocaleString('en-IN')} (${expenseCount} ${escapeHtml(tr(lang, 'entries', 'નોંધો', 'प्रविष्टियाँ'))})
                · ${escapeHtml(tr(lang, 'Fuel', 'ફ્યુઅલ', 'ईंधन'))} ₹${expenseSummary.fuelSpend.toLocaleString('en-IN')}
                · ${escapeHtml(tr(lang, 'Tolls', 'ટોલ', 'टोल'))} ₹${expenseSummary.tollSpend.toLocaleString('en-IN')}
                · ${escapeHtml(tr(lang, 'Food & Stay', 'જમવાનું/રોકાણ', 'भोजन/ठहराव'))} ₹${(expenseSummary.foodSpend + expenseSummary.staySpend).toLocaleString('en-IN')}
              </div>`
            : ''
        }
        ${
          journeyStatus.closingNote
            ? `<p class="closing-note">${escapeHtml(journeyStatus.closingNote)}</p>`
            : ''
        }
      </section>
    `
    : '';

  const chaptersSection = options.includeDayChapters
    ? tripDays
        .map((day) => {
          const note = dayNotes[day.dayNumber]?.trim();
          const dayHighlight = dailyHighlights?.[day.dayNumber]?.trim();
          const dayPhotos = options.includePhotos
            ? photoItems.filter((p) => p.dayNumber === day.dayNumber)
            : [];
          const dayCrossed = day.stops.filter((s) => Boolean(crossedStops[s.id]));

          const stopsMarkup = day.stops
            .map((stop, idx) => {
              const crossed = Boolean(crossedStops[stop.id]);
              return `
                <li class="stop-row ${crossed ? 'is-done' : ''}">
                  <span class="stop-num">${String(idx + 1).padStart(2, '0')}</span>
                  <div class="stop-body">
                    <div class="stop-top">
                      <strong>${escapeHtml(t(stop.title, lang))}</strong>
                      <span class="stop-time">${escapeHtml(stop.time)} · ${crossed ? '✓ ' + escapeHtml(tr(lang, 'Visited', 'પૂર્ણ', 'पूर्ण')) : escapeHtml(tr(lang, 'Planned', 'આયોજિત', 'योजना'))}</span>
                    </div>
                    <p>${escapeHtml(t(stop.subtitle, lang))}</p>
                  </div>
                </li>
              `;
            })
            .join('');

          const photosMarkup =
            dayPhotos.length > 0
              ? `<div class="photo-grid">
                  ${dayPhotos
                    .map(
                      (photo) => `
                        <figure class="photo-card">
                          <img src="${escapeHtml(resolvePhotoUrlForHtml(photo.url))}" alt="${escapeHtml(photo.caption || day.title.en)}" />
                          ${photo.caption ? `<figcaption>${escapeHtml(photo.caption)}</figcaption>` : ''}
                        </figure>
                      `,
                    )
                    .join('')}
                </div>`
              : '';

          return `
            <article class="card chapter-card">
              <div class="chapter-head">
                <div>
                  <div class="chapter-kicker">${escapeHtml(t(day.dateFull, lang))} · ${day.totalKm} km</div>
                  <h3>${escapeHtml(t(day.title, lang))}</h3>
                  <p class="chapter-route">${escapeHtml(t(day.routeSummary, lang))}</p>
                </div>
                <div class="chapter-badge">${dayCrossed.length}/${day.stops.length} ${escapeHtml(tr(lang, 'stops', 'સ્થળો', 'पड़ाव'))}</div>
              </div>
              ${dayHighlight ? `<div class="family-note"><strong>${escapeHtml(tr(lang, 'Day Story Highlight:', 'દિવસની ખાસ યાદ:', 'दिन की मुख्य कहानी:'))}</strong> ${escapeHtml(dayHighlight)}</div>` : ''}
              ${note ? `<div class="family-note"><strong>${escapeHtml(tr(lang, 'Day Memory Note:', 'દિવસની યાદ:', 'दिन की याद:'))}</strong> ${escapeHtml(note)}</div>` : ''}
              <ul class="stop-list">${stopsMarkup}</ul>
              ${photosMarkup}
            </article>
          `;
        })
        .join('')
    : options.includePhotos && photoItems.length > 0
      ? `<section class="card">
          <h2>${escapeHtml(tr(lang, 'Family Photo Album', 'પરિવાર ફોટો આલ્બમ', 'पारिवारिक फ़ोटो एल्बम'))}</h2>
          <div class="photo-grid">
            ${photoItems
              .map(
                (photo) => `
                  <figure class="photo-card">
                    <img src="${escapeHtml(resolvePhotoUrlForHtml(photo.url))}" alt="${escapeHtml(photo.caption || 'Kutch photo')}" />
                    ${photo.caption ? `<figcaption>Day ${photo.dayNumber} · ${escapeHtml(photo.caption)}</figcaption>` : ''}
                  </figure>
                `,
              )
              .join('')}
          </div>
        </section>`
      : '';

  const reviewsSection =
    options.includeReviews && reviews.length > 0
      ? `<section class="card">
          <h2>${escapeHtml(tr(lang, 'Family Reviews & Travel Wisdom', 'પરિવારના રિવ્યુ અને ટિપ્સ', 'परिवार के रिव्यू व टिप्स'))}</h2>
          <div class="review-list">
            ${reviews
              .map(
                (rev) => `
                  <div class="review-item">
                    <div class="review-meta">${'★'.repeat(rev.rating)}${'☆'.repeat(Math.max(0, 5 - rev.rating))} · ${escapeHtml(rev.author)}</div>
                    <h4>${escapeHtml(rev.title)}</h4>
                    <p>${escapeHtml(rev.content)}</p>
                  </div>
                `,
              )
              .join('')}
          </div>
        </section>`
      : '';

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.bookTitle)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Georgia, "Times New Roman", serif;
      background: #FAF8F4;
      color: #1D1A17;
      line-height: 1.6;
      padding: 28px 16px 60px;
    }
    .book { max-width: 860px; margin: 0 auto; }
    .cover {
      background: linear-gradient(135deg, #1D3557 0%, #243C5A 60%, #8A3321 100%);
      color: #FAF8F4;
      border-radius: 24px;
      padding: 40px 32px;
      margin-bottom: 24px;
    }
    .cover-kicker {
      font-family: ui-monospace, monospace;
      font-size: 12px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #F4B972;
    }
    .cover h1 { font-size: 36px; line-height: 1.15; margin-top: 10px; }
    .cover-sub { font-family: system-ui, sans-serif; font-size: 15px; opacity: 0.9; margin-top: 12px; }
    .cover-meta { font-family: system-ui, sans-serif; font-size: 13px; opacity: 0.78; margin-top: 18px; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 12px; }
    .card {
      background: #FFFFFF;
      border: 1px solid #E4DBCB;
      border-radius: 20px;
      padding: 24px;
      margin-bottom: 20px;
      page-break-inside: avoid;
    }
    h2 { font-size: 22px; color: #1D3557; margin-bottom: 14px; }
    h3 { font-size: 20px; color: #1D1A17; margin-top: 4px; }
    .stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .stat { background: #FAF8F4; border: 1px solid #E4DBCB; border-radius: 14px; padding: 12px 14px; }
    .stat-label { font-family: system-ui, sans-serif; font-size: 11px; color: #665E54; text-transform: uppercase; letter-spacing: 0.04em; }
    .stat-val { font-family: ui-monospace, monospace; font-size: 19px; font-weight: 700; color: #1D3557; margin-top: 4px; }
    .weather-strip { margin-top: 14px; font-family: system-ui, sans-serif; font-size: 13px; background: #EEF4FA; border: 1px solid #C7D7E8; border-radius: 12px; padding: 10px 14px; color: #1D3557; }
    .highlight-quote { margin-top: 14px; border-left: 3px solid #C4452B; padding-left: 14px; font-style: italic; font-size: 16px; color: #1D1A17; }
    .closing-note { margin-top: 10px; font-family: system-ui, sans-serif; font-size: 14px; color: #5E564C; }
    .chapter-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; border-bottom: 1px solid #EFE8DA; padding-bottom: 12px; margin-bottom: 14px; }
    .chapter-kicker { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 600; color: #C4452B; }
    .chapter-route { font-family: system-ui, sans-serif; font-size: 13px; color: #5E564C; margin-top: 4px; }
    .chapter-badge { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; color: #2E634D; background: #EEF5F1; border: 1px solid #CBE0D4; border-radius: 10px; padding: 5px 10px; white-space: nowrap; }
    .family-note { font-family: system-ui, sans-serif; font-size: 13px; background: #FDF9F1; border: 1px solid #ECE0CA; border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; }
    .stop-list { list-style: none; display: grid; gap: 8px; }
    .stop-row { display: flex; gap: 10px; padding: 9px 12px; border-radius: 12px; border: 1px solid #EFE8DA; background: #FAF8F4; font-family: system-ui, sans-serif; }
    .stop-row.is-done { background: #F3F8F5; border-color: #BBD8C8; }
    .stop-num { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; color: #1D3557; padding-top: 2px; }
    .stop-body { flex: 1; }
    .stop-top { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
    .stop-time { font-family: ui-monospace, monospace; font-size: 11px; color: #2E634D; white-space: nowrap; }
    .stop-body p { font-size: 12px; color: #5E564C; margin-top: 2px; }
    .photo-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
    .photo-card { border: 1px solid #E4DBCB; border-radius: 14px; overflow: hidden; background: #FAF8F4; }
    .photo-card img { width: 100%; height: 220px; object-fit: cover; display: block; }
    .photo-card figcaption { font-family: system-ui, sans-serif; font-size: 12px; padding: 8px 10px; color: #3E3832; }
    .review-list { display: grid; gap: 10px; }
    .review-item { border: 1px solid #EFE8DA; border-radius: 12px; padding: 12px 14px; background: #FAF8F4; font-family: system-ui, sans-serif; }
    .review-meta { font-size: 12px; color: #C97D20; font-weight: 700; }
    .review-item h4 { font-family: Georgia, serif; font-size: 16px; color: #1D1A17; margin-top: 4px; }
    .review-item p { font-size: 13px; color: #4F473E; margin-top: 4px; }
    @media (max-width: 640px) {
      .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .photo-grid { grid-template-columns: 1fr; }
      .cover h1 { font-size: 28px; }
    }
    @media print {
      body { background: #fff; padding: 0; }
      .cover { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <main class="book">
    <header class="cover">
      <div class="cover-kicker">${escapeHtml(tr(lang, 'Kutch Yatra · Family Keepsake Memory Book', 'કચ્છ યાત્રા · પરિવાર યાદગીરી પુસ્તક', 'कच्छ यात्रा · पारिवारिक स्मृति पुस्तक'))}</div>
      <h1>${escapeHtml(options.bookTitle)}</h1>
      <p class="cover-sub">${escapeHtml(options.dedication)}</p>
      <div class="cover-meta">${escapeHtml(activeVehicle.name)} · 19–24 Dec 2026 · ${kmValue.toLocaleString('en-IN')} km</div>
    </header>
    ${statsSection}
    ${chaptersSection}
    ${reviewsSection}
  </main>
</body>
</html>`;
}

export function downloadFamilyMemoryBookHtml(input: FamilyMemoryBookInput) {
  const html = buildFamilyMemoryBookHtml(input);
  downloadTextFile(
    html,
    `kutch-yatra-family-memory-book-${input.lang}.html`,
    'text/html;charset=utf-8',
  );
}
