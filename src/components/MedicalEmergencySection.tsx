import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Baby,
  Car,
  Check,
  CheckCircle2,
  Copy,
  Cross,
  ExternalLink,
  HeartHandshake,
  LocateFixed,
  Navigation,
  Phone,
  Radar,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Users,
} from 'lucide-react';
import { lookupLocalCoord } from '../data/kutchCoordinates';
import {
  CAR_FIRST_AID_KIT_ITEMS,
  EMERGENCY_HELPLINES,
  MEDICAL_EMERGENCY_STOPS,
  MEDICAL_STOP_LEVEL_LABELS,
  SEVERITY_PROTOCOLS,
  type MedicalEmergencyStop,
  type MedicalSeverity,
  type PatientGroup,
} from '../data/medicalEmergencyData';
import { buildOpenStreetMapUrl, t, tr } from '../data/tripData';
import { haversineMeters } from '../domain/shared/geo';
import type { LiveGpsState } from '../hooks/useLiveGps';
import {
  formatDistanceMeters,
  geocodePlaceFree,
  searchNearbyFree,
  type FreeNearbyPlace,
} from '../services/freeNavigationService';
import type { InAppNavTarget, LatLngPoint } from '../types/navigation';
import type { Lang, TripDay, TripMeta, TripStop } from '../types/trip';

interface MedicalEmergencySectionProps {
  lang: Lang;
  activeDay: TripDay;
  activeStop: TripStop | null;
  liveGps: LiveGpsState;
  onToggleLiveGps: () => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
}

type StopFilterMode = 'recommended' | 'day' | '24x7' | 'all';

interface RankedMedicalStop {
  stop: MedicalEmergencyStop;
  roadKm: number | null;
  etaMinutes: number | null;
}

const WINDING_FACTOR = 1.18;

export function findRecommendedMedicalTarget(params: {
  severity: MedicalSeverity;
  origin: LatLngPoint | null;
  activeDayNumber: number;
}): RankedMedicalStop | null {
  const { severity, origin, activeDayNumber } = params;
  const ranked = MEDICAL_EMERGENCY_STOPS.map((stop) => {
    const roadKm = origin
      ? Math.max(0.4, Number(((haversineMeters(origin, stop.coords) / 1000) * WINDING_FACTOR).toFixed(1)))
      : null;
    const etaMinutes = roadKm !== null ? Math.max(2, Math.round((roadKm / 46) * 60)) : null;
    return { stop, roadKm, etaMinutes };
  });

  if (origin) {
    ranked.sort((a, b) => (a.roadKm ?? 9999) - (b.roadKm ?? 9999));
  } else {
    ranked.sort((a, b) => {
      const aDay = a.stop.dayTags.includes(activeDayNumber) ? 0 : 1;
      const bDay = b.stop.dayTags.includes(activeDayNumber) ? 0 : 1;
      return aDay - bDay;
    });
  }

  if (severity === 'critical') {
    const near24x7 = ranked.find(
      (r) => r.stop.open24x7 && (r.stop.level === 'trauma_24x7' || (r.roadKm !== null && r.roadKm <= 55)),
    );
    return near24x7 ?? ranked.find((r) => r.stop.level === 'trauma_24x7') ?? ranked[0] ?? null;
  }

  if (severity === 'urgent') {
    return ranked.find((r) => r.stop.open24x7) ?? ranked[0] ?? null;
  }

  return (
    ranked.find((r) => r.stop.level === 'pharmacy_hub' && (r.roadKm === null || r.roadKm <= 45)) ??
    ranked[0] ??
    null
  );
}

export function MedicalEmergencySection({
  lang,
  activeDay,
  activeStop,
  liveGps,
  onToggleLiveGps,
  onNavigateInApp,
  tripMeta,
  isKutchTrip = true,
}: MedicalEmergencySectionProps) {
  const [severity, setSeverity] = useState<MedicalSeverity>('urgent');
  const [patientGroup, setPatientGroup] = useState<PatientGroup>('all');
  const [stopFilter, setStopFilter] = useState<StopFilterMode>('recommended');
  const [copiedSos, setCopiedSos] = useState(false);

  const [osmPlaces, setOsmPlaces] = useState<FreeNearbyPlace[]>([]);
  const [osmLoading, setOsmLoading] = useState(false);
  const [osmError, setOsmError] = useState<string | null>(null);
  const [osmScannedOnce, setOsmScannedOnce] = useState(false);
  const [geocodedAnchor, setGeocodedAnchor] = useState<LatLngPoint | null>(null);
  const [showKutchDirectory, setShowKutchDirectory] = useState(false);

  const fallbackQuery = activeStop?.mapsQuery || activeDay.stops[0]?.mapsQuery || tripMeta?.destination || '';

  useEffect(() => {
    if (isKutchTrip || liveGps.coords || !fallbackQuery.trim()) {
      setGeocodedAnchor(null);
      return;
    }
    let cancelled = false;
    void geocodePlaceFree(fallbackQuery).then((res) => {
      if (!cancelled) {
        setGeocodedAnchor(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isKutchTrip, liveGps.coords, fallbackQuery]);

  const originCoord = useMemo<LatLngPoint | null>(() => {
    if (liveGps.coords) return liveGps.coords;
    if (activeStop) {
      const stopPt = lookupLocalCoord(activeStop.mapsQuery);
      if (stopPt) return stopPt;
    }
    for (const s of activeDay.stops) {
      const pt = lookupLocalCoord(s.mapsQuery);
      if (pt) return pt;
    }
    if (geocodedAnchor) return geocodedAnchor;
    return isKutchTrip ? { lat: 23.2498, lng: 69.6716 } : null;
  }, [liveGps.coords, activeStop, activeDay, geocodedAnchor, isKutchTrip]);

  const originLabel = liveGps.coords
    ? tr(
        lang,
        `Live GPS (${liveGps.coords.lat.toFixed(3)}, ${liveGps.coords.lng.toFixed(3)})`,
        `લાઇવ GPS (${liveGps.coords.lat.toFixed(3)}, ${liveGps.coords.lng.toFixed(3)})`,
        `लाइव GPS (${liveGps.coords.lat.toFixed(3)}, ${liveGps.coords.lng.toFixed(3)})`,
      )
    : activeStop
      ? tr(
          lang,
          `Near ${t(activeStop.title, lang)} (Day ${activeDay.dayNumber})`,
          `${t(activeStop.title, lang)} પાસે (દિવસ ${activeDay.dayNumber})`,
          `${t(activeStop.title, lang)} के पास (दिन ${activeDay.dayNumber})`,
        )
      : tr(lang, `Day ${activeDay.dayNumber} Corridor`, `દિવસ ${activeDay.dayNumber} રૂટ`, `दिन ${activeDay.dayNumber} मार्ग`);

  const protocol = SEVERITY_PROTOCOLS[severity];
  const activeSigns = protocol.signsByGroup[patientGroup] ?? protocol.signsByGroup.all;
  const activeSteps = protocol.stepsByGroup[patientGroup] ?? protocol.stepsByGroup.all;

  const recommendedTarget = useMemo(
    () =>
      isKutchTrip
        ? findRecommendedMedicalTarget({
            severity,
            origin: originCoord,
            activeDayNumber: activeDay.dayNumber,
          })
        : null,
    [isKutchTrip, severity, originCoord, activeDay.dayNumber],
  );

  const rankedStops = useMemo<RankedMedicalStop[]>(() => {
    const withDist = MEDICAL_EMERGENCY_STOPS.map((stop) => {
      const roadKm = originCoord
        ? Math.max(
            0.4,
            Number(((haversineMeters(originCoord, stop.coords) / 1000) * WINDING_FACTOR).toFixed(1)),
          )
        : null;
      const etaMinutes = roadKm !== null ? Math.max(2, Math.round((roadKm / 46) * 60)) : null;
      return { stop, roadKm, etaMinutes };
    });

    withDist.sort((a, b) => (a.roadKm ?? 9999) - (b.roadKm ?? 9999));

    if (stopFilter === 'day') {
      const dayMatches = withDist.filter((item) => item.stop.dayTags.includes(activeDay.dayNumber));
      return dayMatches.length > 0 ? dayMatches : withDist;
    }
    if (stopFilter === '24x7') {
      return withDist.filter((item) => item.stop.open24x7);
    }
    if (stopFilter === 'recommended') {
      if (severity === 'critical') {
        const prioritized = withDist.filter(
          (item) =>
            item.stop.open24x7 &&
            (item.stop.level === 'trauma_24x7' ||
              item.stop.dayTags.includes(activeDay.dayNumber) ||
              (item.roadKm !== null && item.roadKm <= 75)),
        );
        return prioritized.slice(0, 6);
      }
      if (severity === 'urgent') {
        return withDist.filter((item) => item.stop.open24x7).slice(0, 6);
      }
      return withDist.slice(0, 6);
    }
    return withDist;
  }, [originCoord, stopFilter, activeDay.dayNumber, severity]);

  const sosMessageText = useMemo(() => {
    const tripHeadline = isKutchTrip
      ? 'KUTCH YATRA MEDICAL HELP'
      : `${(tripMeta?.title || tripMeta?.destination || 'TRAVEL').toUpperCase()} MEDICAL HELP`;
    const coordStr = originCoord
      ? `https://maps.google.com/?q=${originCoord.lat.toFixed(5)},${originCoord.lng.toFixed(5)}`
      : tripMeta?.destination || 'Current Route';
    const targetName = isKutchTrip
      ? recommendedTarget
        ? t(recommendedTarget.stop.name, lang)
        : 'GK General Hospital Bhuj'
      : osmPlaces[0]?.name || tr(lang, 'Nearest Hospital / Clinic', 'નજીકની હોસ્પિટલ / ક્લિનિક', 'नज़दीकी अस्पताल / क्लिनिक');
    return tr(
      lang,
      `${tripHeadline} (${severity.toUpperCase()}): Need assistance near ${originLabel}. Location pin: ${coordStr}. Heading toward: ${targetName}.`,
      `${isKutchTrip ? 'કચ્છ યાત્રા' : tripMeta?.title || 'પ્રવાસ'} મેડિકલ મદદ (${severity.toUpperCase()}): ${originLabel} પાસે મદદની જરૂર છે. લોકેશન: ${coordStr}. નજીકની હોસ્પિટલ: ${targetName}.`,
      `${isKutchTrip ? 'कच्छ यात्रा' : tripMeta?.title || 'यात्रा'} मेडिकल सहायता (${severity.toUpperCase()}): ${originLabel} के पास सहायता चाहिए। लोकेशन: ${coordStr}। नज़दीकी अस्पताल: ${targetName}।`,
    );
  }, [originCoord, originLabel, recommendedTarget, severity, lang, isKutchTrip, tripMeta, osmPlaces]);

  const handleCopySos = async () => {
    try {
      await navigator.clipboard.writeText(sosMessageText);
      setCopiedSos(true);
      window.setTimeout(() => setCopiedSos(false), 2400);
    } catch {
      setCopiedSos(true);
      window.setTimeout(() => setCopiedSos(false), 2400);
    }
  };

  const handleScanNearbyOsm = async () => {
    if (osmLoading) return;
    setOsmLoading(true);
    setOsmError(null);
    setOsmScannedOnce(true);
    try {
      let center = originCoord;
      if (!center && fallbackQuery.trim()) {
        const geocoded = await geocodePlaceFree(fallbackQuery);
        if (geocoded) {
          center = geocoded;
          setGeocodedAnchor(geocoded);
        }
      }
      if (!center) {
        setOsmError(
          tr(
            lang,
            'Turn on Live GPS or add a stop/destination location to scan nearby clinics within 30 km.',
            '૩૦ કિમીમાં નજીકના ક્લિનિક શોધવા લાઇવ GPS ચાલુ કરો અથવા સ્થળ ઉમેરો.',
            '30 किमी में नज़दीकी क्लिनिक खोजने के लिए लाइव GPS चालू करें या गंतव्य जोड़ें।',
          ),
        );
        return;
      }

      const places = await searchNearbyFree({
        center,
        category: 'medical',
        radiusMeters: 30000,
      });
      setOsmPlaces(places.slice(0, 8));
      if (places.length === 0) {
        setOsmError(
          isKutchTrip
            ? tr(
                lang,
                'No extra OpenStreetMap clinics found within 30 km (or weak signal). Use our offline-verified Kutch hospital directory below.',
                '૩૦ કિમીમાં વધારાના મેપ ક્લિનિક મળ્યા નથી (અથવા નબળું નેટવર્ક). નીચેની ઓફલાઇન વેરિફાઇડ હોસ્પિટલ યાદી વાપરો.',
                '30 किमी में अतिरिक्त मानचित्र क्लिनिक नहीं मिले (या कमज़ोर नेटवर्क)। नीचे ऑफ़लाइन सत्यापित अस्पताल सूची का उपयोग करें।',
              )
            : tr(
                lang,
                'No OpenStreetMap clinics found within 30 km of this pin. Call 108/112 or toggle Live GPS for an exact road scan.',
                'આ સ્થળના ૩૦ કિમીમાં કોઈ મેપ ક્લિનિક મળ્યું નથી. ૧૦૮/૧૧૨ પર કૉલ કરો અથવા લાઇવ GPS વાપરો.',
                'इस स्थान के 30 किमी में कोई मैप क्लिनिक नहीं मिला। 108/112 पर कॉल करें या लाइव GPS चालू करें।',
              ),
        );
      }
    } catch {
      setOsmError(
        isKutchTrip
          ? tr(
              lang,
              'Live map lookup is offline right now — showing offline-verified Kutch hospitals and CHCs with exact distances.',
              'હાલ ઓનલાઇન મેપ ઉપલબ્ધ નથી — અંતર સાથે ઓફલાઇન વેરિફાઇડ હોસ્પિટલો બતાવેલ છે.',
              'अभी ऑनलाइन मैप उपलब्ध नहीं है — सटीक दूरी के साथ ऑफ़लाइन सत्यापित अस्पताल दिखाए गए हैं।',
            )
          : tr(
              lang,
              'Live map lookup is unavailable right now — call 108/112 or check local emergency services.',
              'હાલ ઓનલાઇન મેપ ઉપલબ્ધ નથી — કૃપા કરીને ૧૦૮/૧૧૨ પર કૉલ કરો.',
              'अभी ऑनलाइन मैप उपलब्ध नहीं है — कृपया 108/112 पर कॉल करें।',
            ),
      );
    } finally {
      setOsmLoading(false);
    }
  };

  const launchInAppHospitalNav = (stop: MedicalEmergencyStop) => {
    onNavigateInApp({
      mode: 'point',
      dayNumber: activeDay.dayNumber,
      destinationQuery: stop.mapsQuery,
      destinationLabel: t(stop.name, lang),
      destinationLocation: stop.coords,
      preferGpsOrigin: true,
      nonce: Date.now(),
    });
  };

  const severityThemes: Record<
    MedicalSeverity,
    {
      activeBtn: string;
      surface: string;
      headingText: string;
      badgeBg: string;
    }
  > = {
    critical: {
      activeBtn:
        'bg-[#A23620] dark:bg-[#C4452B] text-white border-[#A23620] dark:border-[#C4452B]',
      surface:
        'bg-[#FDF3EF] dark:bg-[#291713] border-[#E8B7A9] dark:border-[#5B2E26]',
      headingText: 'text-[#8F2F1B] dark:text-[#F5A897]',
      badgeBg: 'bg-[#A23620] text-white',
    },
    urgent: {
      activeBtn:
        'bg-[#9A5810] dark:bg-[#C97D20] text-white border-[#9A5810] dark:border-[#C97D20]',
      surface:
        'bg-[#FDF6EA] dark:bg-[#251D11] border-[#E8CFA6] dark:border-[#523D1E]',
      headingText: 'text-[#7D470C] dark:text-[#F5C67E]',
      badgeBg: 'bg-[#9A5810] text-white',
    },
    mild: {
      activeBtn:
        'bg-[#2E634D] dark:bg-[#2E634D] text-white border-[#2E634D]',
      surface:
        'bg-[#F3F8F5] dark:bg-[#16261E] border-[#CBE0D4] dark:border-[#29493B]',
      headingText: 'text-[#204938] dark:text-[#8CD4B5]',
      badgeBg: 'bg-[#2E634D] text-white',
    },
  };

  const activeTheme = severityThemes[severity];

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#FAF8F4] dark:bg-[#141210]">
      {/* 1. One-Tap Emergency Helplines + Location Anchor Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#E4DBCB] dark:border-[#302A24]">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#665E54] dark:text-[#A89E90]">
            {isKutchTrip
              ? tr(
                  lang,
                  'Offline-Ready Medical Triage & Kutch Emergency Stops',
                  'ઓફલાઇન મેડિકલ મદદ અને કચ્છ ઇમરજન્સી હોસ્પિટલ માર્ગદર્શિકા',
                  'ऑफ़लाइन मेडिकल सहायता और कच्छ आपातकालीन अस्पताल मार्गदर्शिका',
                )
              : tr(
                  lang,
                  `Medical Triage & Nearby Emergency Stops · ${tripMeta?.destination || 'Any Route'}`,
                  `મેડિકલ મદદ અને નજીકના ઇમરજન્સી સ્ટોપ · ${tripMeta?.destination || 'તમારો રૂટ'}`,
                  `मेडिकल सहायता और नज़दीकी अस्पताल · ${tripMeta?.destination || 'आपका मार्ग'}`,
                )}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#1D1A17] dark:text-[#F4EFE6]">
            <span className="font-semibold">{originLabel}</span>
            {!liveGps.isTracking && (
              <>
                <span aria-hidden="true" className="text-[#9A9083]">·</span>
                <button
                  type="button"
                  onClick={onToggleLiveGps}
                  className="inline-flex items-center gap-1 font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Use Live GPS', 'લાઇવ GPS ચાલુ કરો', 'लाइव GPS चालू करें')}</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(sosMessageText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E634D] text-white text-xs font-semibold hover:bg-[#244E3D] transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{tr(lang, 'WhatsApp GPS SOS', 'WhatsApp લોકેશન SOS', 'WhatsApp लोकेशन SOS')}</span>
          </a>
          <button
            type="button"
            onClick={() => void handleCopySos()}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#EFEAE0] dark:hover:bg-[#26211C] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedSos ? <Check className="w-3.5 h-3.5 text-[#2E634D]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copiedSos
                ? tr(lang, 'SOS Copied ✓', 'કોપી થયું ✓', 'कॉपी हुआ ✓')
                : tr(lang, 'Copy GPS Text', 'GPS સંદેશ કોપી કરો', 'GPS संदेश कॉपी करें')}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Quick Dial Emergency Numbers Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {EMERGENCY_HELPLINES.map((line) => (
          <a
            key={line.id}
            href={`tel:${line.number}`}
            className={`min-h-[72px] rounded-xl border p-3 flex items-start justify-between gap-2.5 transition-colors ${
              line.number === '108'
                ? 'bg-[#FDF3EF] dark:bg-[#2B1713] border-[#E8B7A9] dark:border-[#5B2E26] hover:border-[#C4452B]'
                : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24] hover:border-[#1D3557]/40'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-mono-num tabular-nums text-base font-bold ${
                    line.number === '108'
                      ? 'text-[#A23620] dark:text-[#F39B87]'
                      : 'text-[#1D3557] dark:text-[#88B4EB]'
                  }`}
                >
                  {line.number}
                </span>
                <span className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                  {t(line.title, lang).replace(/^(108|112|104|1033|૧૦૮|૧૧૨|૧૦૪|૧૦૩૩)\s*/, '')}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#5E564C] dark:text-[#A89E90] leading-snug line-clamp-2">
                {t(line.detail, lang)}
              </p>
            </div>
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                line.number === '108'
                  ? 'bg-[#A23620] text-white'
                  : 'bg-[#EEF4FA] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#88B4EB]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
            </span>
          </a>
        ))}
      </div>

      {/* 3. Interactive Severity Assessment & Patient Focus Controls */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'Step 1 · Select Medical Severity',
                'પગલું ૧ · તકલીફની ગંભીરતા પસંદ કરો',
                'चरण 1 · स्थिति की गंभीरता चुनें',
              )}
            </h3>
            <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
              {tr(
                lang,
                'Tap severity + who needs care for clear step-by-step road protocol and the right hospital stop.',
                'ઝડપી પ્રાથમિક સારવાર અને યોગ્ય હોસ્પિટલ જોવા માટે ગંભીરતા અને વ્યક્તિ પસંદ કરો.',
                'तुरंत सही प्राथमिक कदम और उपयुक्त अस्पताल देखने के लिए गंभीरता व व्यक्ति चुनें।',
              )}
            </p>
          </div>

          {/* Patient Focus Filter Buttons */}
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]"
            role="group"
            aria-label={tr(lang, 'Patient focus', 'કોના માટે મદદ', 'किसके लिए सहायता')}
          >
            {(
              [
                { id: 'all' as PatientGroup, icon: Users, label: tr(lang, 'All Family', 'બધા', 'सभी') },
                { id: 'toddler' as PatientGroup, icon: Baby, label: tr(lang, 'Toddler', 'બાળક', 'शिशु') },
                { id: 'elders' as PatientGroup, icon: HeartHandshake, label: tr(lang, 'Elders 65+', 'વડીલો', 'बुजुर्ग') },
                { id: 'driver' as PatientGroup, icon: Car, label: tr(lang, 'Driver', 'ડ્રાઇવર', 'ड्राइवर') },
              ] as const
            ).map((grp) => {
              const Icon = grp.icon;
              const active = patientGroup === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setPatientGroup(grp.id)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                      : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{grp.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Severity Segmented Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {(
            [
              {
                id: 'critical' as MedicalSeverity,
                icon: ShieldAlert,
                label: tr(lang, 'Red · Critical Emergency', 'લાલ · અતિ ગંભીર (૧૦૮)', 'लाल · अति गंभीर (108)'),
                hint: tr(lang, 'Chest pain, unconscious, fits, breathing distress', 'છાતીમાં દુખાવો, બેભાન, આંચકી, શ્વાસની તકલીફ', 'सीने में दर्द, बेहोशी, दौरा, साँस की तकलीफ़'),
              },
              {
                id: 'urgent' as MedicalSeverity,
                icon: Activity,
                label: tr(lang, 'Amber · Doctor Within 1–2h', 'પીળો · ૧–૨ કલાકમાં ડૉક્ટર', 'पीला · 1–2 घंटे में डॉक्टर'),
                hint: tr(lang, 'High fever, vomiting, BP/sugar dip, deep cut', 'વધુ તાવ, ઊલટી, BP/સુગર, ઊંડો ઘા', 'तेज़ बुखार, उल्टी, BP/शुगर, गहरा घाव'),
              },
              {
                id: 'mild' as MedicalSeverity,
                icon: Cross,
                label: tr(lang, 'Green · Mild & Pharmacy', 'લીલો · સામાન્ય / ફર્સ્ટ-એઇડ', 'हरा · हल्की समस्या / दवा'),
                hint: tr(lang, 'Motion sickness, acidity, dust cough, scrape', 'ઉબકા, એસિડિટી, ધૂળની ખાંસી, નાનો ઉઝરડો', 'मितली, एसिडिटी, धूल खांसी, हल्की खरोंच'),
              },
            ] as const
          ).map((tier) => {
            const Icon = tier.icon;
            const active = severity === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSeverity(tier.id)}
                className={`min-h-[68px] text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                  active
                    ? severityThemes[tier.id].activeBtn
                    : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24] text-[#1D1A17] dark:text-[#F4EFE6] hover:border-[#1D3557]/40'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tier.label}</span>
                </div>
                <p
                  className={`mt-1 text-xs leading-snug ${
                    active ? 'text-white/90' : 'text-[#5E564C] dark:text-[#A89E90]'
                  }`}
                >
                  {tier.hint}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Severity Action Plan Card */}
        <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${activeTheme.surface}`}>
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className={`px-2 py-0.5 rounded-md ${activeTheme.badgeBg}`}>
                  {t(protocol.title, lang)}
                </span>
                <span className={activeTheme.headingText}>{t(protocol.targetTimeframe, lang)}</span>
              </div>
              <p className="text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(protocol.subtitle, lang)}
              </p>
            </div>

            {(recommendedTarget || !isKutchTrip) && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {severity === 'critical' && (
                  <a
                    href="tel:108"
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#A23620] text-white text-xs font-semibold hover:bg-[#8A2C19] transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{tr(lang, 'Call 108 Now', 'હમણાં ૧૦૮ કરો', 'अभी 108 कॉल करें')}</span>
                  </a>
                )}
                {recommendedTarget ? (
                  <button
                    type="button"
                    onClick={() => launchInAppHospitalNav(recommendedTarget.stop)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>
                      {tr(lang, 'Go to', 'નેવિગેટ કરો:', 'रास्ता देखें:')}{' '}
                      {t(recommendedTarget.stop.name, lang).split('(')[0].trim()}
                      {recommendedTarget.roadKm !== null ? ` (${recommendedTarget.roadKm} km)` : ''}
                    </span>
                  </button>
                ) : osmPlaces[0] ? (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateInApp({
                        mode: 'point',
                        dayNumber: activeDay.dayNumber,
                        destinationQuery: osmPlaces[0].address || osmPlaces[0].name,
                        destinationLabel: osmPlaces[0].name,
                        destinationLocation: osmPlaces[0].location,
                        preferGpsOrigin: true,
                        nonce: Date.now(),
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>
                      {tr(lang, 'Go to', 'નેવિગેટ કરો:', 'रास्ता देखें:')} {osmPlaces[0].name} (
                      {formatDistanceMeters(osmPlaces[0].distanceMeters)})
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleScanNearbyOsm()}
                    disabled={osmLoading}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Radar className="w-4 h-4" />
                    <span>
                      {osmLoading
                        ? tr(lang, 'Scanning…', 'શોધે છે…', 'खोज जारी…')
                        : tr(lang, 'Find Nearest Clinic', 'નજીકની હોસ્પિટલ શોધો', 'नज़दीकी अस्पताल खोजें')}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-black/8 dark:border-white/10">
            {/* Warning Signs */}
            <div className="space-y-2">
              <p className={`text-xs font-semibold flex items-center gap-1.5 ${activeTheme.headingText}`}>
                <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(lang, 'Check These Signs First', 'આ લક્ષણો તપાસો', 'पहले ये लक्षण जाँचें')}
                </span>
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#2A2520] dark:text-[#E5DED4]">
                {activeSigns.map((sign, i) => (
                  <li key={i} className="flex items-start gap-2 leading-relaxed">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current shrink-0 opacity-70" />
                    <span>{t(sign, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Step-by-Step Protocol */}
            <div className="space-y-2">
              <p className={`text-xs font-semibold flex items-center gap-1.5 ${activeTheme.headingText}`}>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(lang, 'Immediate Step-by-Step Actions', 'તાત્કાલિક કરવા જેવાં પગલાં', 'तुरंत करने योग्य कदम')}
                </span>
              </p>
              <ol className="space-y-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6]">
                {activeSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="font-mono-num tabular-nums font-bold text-xs px-1.5 py-0.5 rounded bg-white/75 dark:bg-black/30 shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{t(step, lang)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="rounded-xl bg-white/75 dark:bg-black/25 px-3.5 py-2.5 text-xs text-[#3E3832] dark:text-[#D5CCC0] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#C4452B] dark:text-[#F07C62] mt-0.5" />
            <span className="leading-relaxed">{t(protocol.avoidNote, lang)}</span>
          </div>
        </div>
      </div>

      {/* 4. Nearest Verified Medical Emergency Stops + Live Overpass Scan */}
      <div className="space-y-3 pt-2 border-t border-[#E4DBCB] dark:border-[#302A24]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {isKutchTrip
                ? tr(
                    lang,
                    'Step 2 · Nearest Verified Medical Emergency Stops',
                    'પગલું ૨ · નજીકના વેરિફાઇડ મેડિકલ અને હોસ્પિટલ સ્ટોપ',
                    'चरण 2 · नज़दीकी सत्यापित अस्पताल व मेडिकल पड़ाव',
                  )
                : tr(
                    lang,
                    'Step 2 · Nearby Hospitals & Emergency Clinics',
                    'પગલું ૨ · નજીકની હોસ્પિટલ અને ઇમરજન્સી ક્લિનિક',
                    'चरण 2 · नज़दीकी अस्पताल और आपातकालीन क्लिनिक',
                  )}
            </h3>
            <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
              {isKutchTrip
                ? tr(
                    lang,
                    'Sorted by road distance from your current GPS or active stop · works 100% offline in White Rann & Dholavira.',
                    'તમારા GPS કે ચાલુ સ્ટોપના અંતર પ્રમાણે ગોઠવેલ · સફેદ રણ અને ધોળાવીરામાં ઓફલાઇન પણ કામ કરે છે.',
                    'आपके GPS या वर्तमान पड़ाव से दूरी के अनुसार क्रमबद्ध · सफ़ेद रण व धोलावीरा में ऑफ़लाइन भी उपलब्ध।',
                  )
                : tr(
                    lang,
                    `Scan OpenStreetMap hospitals & pharmacies within 30 km of ${tripMeta?.destination || 'your active stop'} or live GPS.`,
                    `${tripMeta?.destination || 'તમારા ચાલુ સ્ટોપ'} કે લાઇવ GPS ની ૩૦ કિમી ત્રિજ્યામાં હોસ્પિટલ અને મેડિકલ સ્ટોર શોધો.`,
                    `${tripMeta?.destination || 'आपके सक्रिय पड़ाव'} या लाइव GPS के 30 किमी दायरे में अस्पताल और दवाख़ाने खोजें।`,
                  )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleScanNearbyOsm()}
            disabled={osmLoading}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#1D3557]/30 dark:border-[#88B4EB]/30 bg-white dark:bg-[#1B1815] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EEF4FA] dark:hover:bg-[#1E2E42] disabled:opacity-60 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            {osmLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Radar className="w-3.5 h-3.5" />
            )}
            <span>
              {osmLoading
                ? tr(lang, 'Scanning 30 km…', '૩૦ કિમીમાં શોધે છે…', '30 किमी में खोज जारी…')
                : tr(lang, 'Scan Live Clinics (30 km)', 'નજીકના ક્લિનિક શોધો (30 km)', 'नज़दीकी क्लिनिक खोजें (30 km)')}
            </span>
          </button>
        </div>

        {/* Live OpenStreetMap Nearby Scan Results (when run online) */}
        {(osmPlaces.length > 0 || (osmScannedOnce && osmError)) && (
          <div className="rounded-xl border border-[#CBE0D4] dark:border-[#29493B] bg-[#F3F8F5] dark:bg-[#16261E] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#204938] dark:text-[#8CD4B5]">
              <span>
                {tr(
                  lang,
                  `Live OpenStreetMap Medical Scan (${osmPlaces.length} found within 30 km)`,
                  `લાઇવ મેપ સ્કેન (૩૦ કિમીમાં ${osmPlaces.length} મળ્યા)`,
                  `लाइव मैप स्कैन (30 किमी में ${osmPlaces.length} मिले)`,
                )}
              </span>
            </div>

            {osmError && <p className="text-xs text-[#5E564C] dark:text-[#C5BBB0]">{osmError}</p>}

            {osmPlaces.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {osmPlaces.map((place) => (
                  <div
                    key={place.id}
                    className="rounded-lg bg-white dark:bg-[#1B1815] border border-[#CBE0D4] dark:border-[#29493B] p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                        {place.name}
                      </p>
                      <p className="text-[11px] font-mono-num text-[#665E54] dark:text-[#A89E90] truncate">
                        {formatDistanceMeters(place.distanceMeters)}
                        {place.extraTag ? ` · ${place.extraTag}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateInApp({
                          mode: 'point',
                          dayNumber: activeDay.dayNumber,
                          destinationQuery: place.address || place.name,
                          destinationLabel: place.name,
                          destinationLocation: place.location,
                          preferGpsOrigin: true,
                          nonce: Date.now(),
                        })
                      }
                      className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D3557] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{tr(lang, 'Go', 'જાઓ', 'जाएँ')}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!isKutchTrip && osmPlaces.length === 0 && !osmLoading && (
          <div className="rounded-xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] bg-white/80 dark:bg-[#1B1815] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#5E564C] dark:text-[#A89E90] leading-relaxed">
              {tr(
                lang,
                `Tap "Scan Live Clinics (30 km)" to load nearest hospitals, trauma centers, and 24×7 pharmacies around ${tripMeta?.destination || 'your active stop'}.`,
                `${tripMeta?.destination || 'તમારા સ્ટોપ'} આસપાસની હોસ્પિટલો અને ૨૪×૭ મેડિકલ સ્ટોર જોવા "Scan Live Clinics (30 km)" દબાવો.`,
                `${tripMeta?.destination || 'आपके पड़ाव'} के पास अस्पताल और 24×7 दवाख़ाने देखने के लिए "Scan Live Clinics (30 km)" पर टैप करें।`,
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowKutchDirectory((v) => !v)}
              className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer shrink-0 text-left sm:text-right"
            >
              {showKutchDirectory
                ? tr(lang, 'Hide Kutch Offline Reference', 'કચ્છ યાદી છુપાવો', 'कच्छ सूची छिपाएँ')
                : tr(lang, 'View Kutch Offline Reference', 'કચ્છ ઓફલાઇન યાદી જુઓ', 'कच्छ ऑफ़लाइन सूची देखें')}
            </button>
          </div>
        )}

        {(isKutchTrip || showKutchDirectory) && (
          <>
            {/* Filter Segmented Bar for Offline Directory */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
              {(
                [
                  { id: 'recommended' as StopFilterMode, label: tr(lang, 'Best Match', 'શ્રેષ્ઠ વિકલ્પ', 'सबसे उपयुक्त') },
                  {
                    id: 'day' as StopFilterMode,
                    label: tr(lang, `Day ${activeDay.dayNumber} Route`, `દિવસ ${activeDay.dayNumber} રૂટ`, `दिन ${activeDay.dayNumber} मार्ग`),
                  },
                  { id: '24x7' as StopFilterMode, label: tr(lang, '24×7 Open', '૨૪×૭ ચાલુ', '24×7 खुले') },
                  {
                    id: 'all' as StopFilterMode,
                    label: tr(
                      lang,
                      `All (${MEDICAL_EMERGENCY_STOPS.length})`,
                      `બધા (${MEDICAL_EMERGENCY_STOPS.length})`,
                      `सभी (${MEDICAL_EMERGENCY_STOPS.length})`,
                    ),
                  },
                ] as const
              ).map((f) => {
                const active = stopFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStopFilter(f.id)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                        : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* Curated Kutch Hospitals & CHCs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {rankedStops.map(({ stop, roadKm, etaMinutes }) => {
                const isTrauma = stop.level === 'trauma_24x7';
                const levelTextColor = isTrauma
                  ? 'text-[#A23620] dark:text-[#F39B87]'
                  : stop.open24x7
                    ? 'text-[#2E634D] dark:text-[#6EC29E]'
                    : 'text-[#9A5810] dark:text-[#F4B972]';

                return (
                  <article
                    key={stop.id}
                    className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div>
                      {/* Clean unboxed metadata row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                        <span className={`font-semibold ${levelTextColor}`}>
                          {t(MEDICAL_STOP_LEVEL_LABELS[stop.level], lang)}
                          {stop.open24x7 ? ' · 24×7' : ''}
                        </span>
                        {roadKm !== null && etaMinutes !== null && (
                          <span className="font-mono-num tabular-nums font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                            ~{roadKm} km · ~{etaMinutes} min
                          </span>
                        )}
                      </div>

                      <h4 className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                        {t(stop.name, lang)}
                      </h4>
                      <p className="text-xs text-[#847A6D] dark:text-[#9A9083] mt-0.5">
                        {t(stop.corridor, lang)} · {tr(lang, 'Days', 'દિવસ', 'दिन')} {stop.dayTags.join(', ')}
                      </p>
                      <p className="mt-2.5 text-xs font-medium text-[#1D3557] dark:text-[#A9C9F2] leading-relaxed">
                        {t(stop.facilities, lang)}
                      </p>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                        {t(stop.roadTip, lang)}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-3">
                      <a
                        href={buildOpenStreetMapUrl(stop.mapsQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#665E54] dark:text-[#A89E90] hover:text-[#1D3557] dark:hover:text-[#88B4EB] hover:underline whitespace-nowrap"
                      >
                        {tr(lang, 'External Map', 'બહાર મેપ ખોલો', 'बाहरी मैप')}
                      </a>

                      <button
                        type="button"
                        onClick={() => launchInAppHospitalNav(stop)}
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>{tr(lang, 'Navigate Here', 'અહીં નેવિગેટ કરો', 'यहाँ नेविगेट करें')}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 5. Car Glovebox First-Aid Reference */}
      <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] p-4 space-y-2.5">
        <p className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
          {tr(
            lang,
            'Car Glovebox First-Aid Essentials Checklist',
            'કારમાં હંમેશા સાથે રાખવાની ફર્સ્ટ-એઇડ સામગ્રી',
            'कार में हमेशा साथ रखने योग्य फ़र्स्ट-एड सामग्री',
          )}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-[#3E3832] dark:text-[#D5CCC0]">
          {CAR_FIRST_AID_KIT_ITEMS.map((item, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E] shrink-0 mt-0.5" />
              <span>{t(item, lang)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
