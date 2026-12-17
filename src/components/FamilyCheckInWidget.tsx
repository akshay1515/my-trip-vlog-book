import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Camera,
  Check,
  Copy,
  Fuel,
  MapPin,
  MessageCircle,
  Pencil,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  Thermometer,
  X,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { RouteWeatherResponse } from '../data/weatherStopsData';
import type {
  CrossedStopRecord,
  DriverId,
  JourneyStatus,
  JourneyWeatherSnapshot,
  Lang,
  TripDay,
  TripStop,
} from '../types/trip';
import {
  CHECKIN_TEMPLATES,
  TEMPLATE_TOKENS,
  buildFamilyCheckInContext,
  formatFamilyCheckInMessage,
  getDefaultTemplatePattern,
  loadCustomCheckInTemplates,
  saveCustomCheckInTemplates,
  type CheckInTemplateId,
  type CustomTemplateStore,
} from '../utils/familyCheckIn';

interface FamilyCheckInWidgetProps {
  lang: Lang;
  isOpen: boolean;
  onToggleOpen: (next: boolean) => void;
  tripDays: TripDay[];
  hiddenStopsByDay: Record<number, TripStop[]>;
  crossedStops: Record<string, CrossedStopRecord>;
  selectedDay: number;
  driverByStop: Record<string, DriverId>;
  journeyStatus: JourneyStatus;
  liveWeather: RouteWeatherResponse | null;
  weatherLog: JourneyWeatherSnapshot[];
}

export function FamilyCheckInWidget({
  lang,
  isOpen,
  onToggleOpen,
  tripDays,
  hiddenStopsByDay,
  crossedStops,
  selectedDay,
  driverByStop,
  journeyStatus,
  liveWeather,
  weatherLog,
}: FamilyCheckInWidgetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [templateId, setTemplateId] = useState<CheckInTemplateId>('safe-arrival');
  const [msgLang, setMsgLang] = useState<Lang>(lang);
  const [overrideStopId, setOverrideStopId] = useState<string | null>(null);
  const [includeProgress, setIncludeProgress] = useState(false);
  const [includeDriver, setIncludeDriver] = useState(false);
  const [includeSunsetHint, setIncludeSunsetHint] = useState(false);
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [customTemplates, setCustomTemplates] = useState<CustomTemplateStore>(() =>
    loadCustomCheckInTemplates(),
  );
  const [isCustomizingTemplate, setIsCustomizingTemplate] = useState(false);
  const [templateEditorDraft, setTemplateEditorDraft] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [copied, setCopied] = useState(false);
  const templateEditorRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync message language when main UI language changes unless user already edited draft
  useEffect(() => {
    setMsgLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onToggleOpen]);

  const activeTemplateKey = `${templateId}:${msgLang}` as const;
  const hasSavedCustomTemplate = Boolean(customTemplates[activeTemplateKey]?.trim());

  // Sync editor draft if template or language changes while customize panel is open
  useEffect(() => {
    if (!isCustomizingTemplate) return;
    setTemplateEditorDraft(
      customTemplates[activeTemplateKey] ??
        getDefaultTemplatePattern(templateId, msgLang),
    );
  }, [activeTemplateKey, customTemplates, isCustomizingTemplate, msgLang, templateId]);

  const context = useMemo(
    () =>
      buildFamilyCheckInContext({
        tripDays,
        hiddenStopsByDay,
        crossedStops,
        selectedDay,
        driverByStop,
        liveWeather,
        weatherLog,
        overrideCurrentStopId: overrideStopId,
      }),
    [
      tripDays,
      hiddenStopsByDay,
      crossedStops,
      selectedDay,
      driverByStop,
      liveWeather,
      weatherLog,
      overrideStopId,
    ],
  );

  const generatedMessage = useMemo(
    () =>
      formatFamilyCheckInMessage(context, journeyStatus, {
        templateId,
        msgLang,
        includeProgress,
        includeDriver,
        includeSunsetHint,
        customTemplates,
      }),
    [
      context,
      journeyStatus,
      templateId,
      msgLang,
      includeProgress,
      includeDriver,
      includeSunsetHint,
      customTemplates,
    ],
  );

  const activeMessage = customDraft !== null ? customDraft : generatedMessage;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(activeMessage)}`;
  const supportsWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleOpenTemplateEditor = () => {
    if (isCustomizingTemplate) {
      setIsCustomizingTemplate(false);
      return;
    }
    setTemplateEditorDraft(
      customTemplates[activeTemplateKey] ??
        getDefaultTemplatePattern(templateId, msgLang),
    );
    setIsCustomizingTemplate(true);
  };

  const handleSaveCustomTemplate = () => {
    const trimmed = templateEditorDraft.trim();
    const nextStore: CustomTemplateStore = { ...customTemplates };
    if (!trimmed || trimmed === getDefaultTemplatePattern(templateId, msgLang)) {
      delete nextStore[activeTemplateKey];
    } else {
      nextStore[activeTemplateKey] = trimmed;
    }
    setCustomTemplates(nextStore);
    saveCustomCheckInTemplates(nextStore);
    setCustomDraft(null);
    setIsCustomizingTemplate(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResetCustomTemplate = () => {
    const defaultText = getDefaultTemplatePattern(templateId, msgLang);
    setTemplateEditorDraft(defaultText);
    const nextStore: CustomTemplateStore = { ...customTemplates };
    delete nextStore[activeTemplateKey];
    setCustomTemplates(nextStore);
    saveCustomCheckInTemplates(nextStore);
    setCustomDraft(null);
  };

  const handleInsertToken = (token: string) => {
    const el = templateEditorRef.current;
    if (!el) {
      setTemplateEditorDraft((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`);
      return;
    }
    const start = el.selectionStart ?? templateEditorDraft.length;
    const end = el.selectionEnd ?? templateEditorDraft.length;
    const updated =
      templateEditorDraft.slice(0, start) +
      token +
      templateEditorDraft.slice(end);
    setTemplateEditorDraft(updated);
    window.requestAnimationFrame(() => {
      el.focus();
      const caret = start + token.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback noop if clipboard denied
    }
  };

  const handleNativeShare = async () => {
    if (!supportsWebShare) return;
    try {
      await navigator.share({
        title: tr(lang, 'Kutch Yatra Check-In', 'કચ્છ યાત્રા ચેક-ઇન', 'कच्छ यात्रा चेक-इन'),
        text: activeMessage,
      });
    } catch {
      // User cancelled native share
    }
  };

  const renderTemplateIcon = (id: CheckInTemplateId) => {
    switch (id) {
      case 'safe-arrival':
        return <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'sightseeing-stop':
        return <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'cng-refuel':
        return <Fuel className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <>
      {/* Compact Floating Trigger Button (bottom-left, symmetric to bottom-right Trip Fuel h-11 button) */}
      <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40">
        <button
          type="button"
          onClick={() => onToggleOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls="family-checkin-widget-panel"
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[#2E634D] dark:bg-[#24523F] text-[#FAF8F4] shadow-md dark:shadow-[0_6px_20px_rgba(0,0,0,0.45)] hover:bg-[#24503E] dark:hover:bg-[#2D644D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E634D]"
        >
          <MessageCircle className="w-4 h-4 text-[#B7E4C7] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-medium">
            {tr(lang, 'Check-In', 'ચેક-ઇન', 'चेक-इन')}
          </span>
          {context.liveTempCelsius !== null && (
            <>
              <span aria-hidden="true" className="text-[#FAF8F4]/40 hidden sm:inline">
                ·
              </span>
              <span className="font-mono-num tabular-nums text-xs sm:text-sm font-semibold text-[#D8F3DC] hidden sm:inline">
                {context.liveTempCelsius}°C
              </span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Slide-Up Family Check-In Composer Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => onToggleOpen(false)}
              className="fixed inset-0 z-40 bg-[#1D1A17]/30 dark:bg-black/55 backdrop-blur-[1px]"
              aria-hidden="true"
            />

            <motion.div
              id="family-checkin-widget-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="family-checkin-heading"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-18 left-4 right-4 sm:bottom-20 sm:left-6 sm:right-auto sm:w-[460px] z-50 rounded-2xl bg-[#FAF8F4] dark:bg-[#161412] border border-[#DFD2BA] dark:border-[#3A332B] shadow-2xl overflow-hidden flex flex-col max-h-[84vh]"
            >
              {/* Drawer Header */}
              <div className="px-5 py-4 border-b border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#6EC29E] flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="family-checkin-heading"
                      className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate"
                    >
                      {tr(
                        lang,
                        'Family WhatsApp Check-In',
                        'પરિવાર વ્હોટ્સએપ ચેક-ઇન',
                        'परिवार व्हाट्सऐप चेक-इन',
                      )}
                    </h3>
                    <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B] truncate">
                      {tr(
                        lang,
                        'Stop, live temp, next halt & ETA · ready in 1 tap',
                        'પડાવ, લાઇવ તાપમાન, આગળનો સ્ટોપ અને સમય',
                        'पड़ाव, लाइव तापमान, अगला स्टॉप व पहुँच समय',
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleOpen(false)}
                  aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#EFEAE0] dark:hover:bg-[#2A241E] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Composer Body */}
              <div className="p-5 space-y-4 overflow-y-auto">
                {/* 4-Metric Live Status Strip */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] px-3 py-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-[#665E54] dark:text-[#A89E90]">
                      <MapPin className="w-3 h-3 text-[#C4452B] dark:text-[#F07C62] shrink-0" aria-hidden="true" />
                      <span>{tr(lang, 'Current Stop', 'હાલનું સ્થળ', 'वर्तमान स्थान')}</span>
                    </div>
                    <div className="mt-1 font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                      {t(context.currentRef.stop.title, lang)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] px-3 py-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-[#665E54] dark:text-[#A89E90]">
                      <Thermometer className="w-3 h-3 text-[#1D3557] dark:text-[#88B4EB] shrink-0" aria-hidden="true" />
                      <span>{tr(lang, 'Live Temp', 'લાઇવ તાપમાન', 'लाइव तापमान')}</span>
                    </div>
                    <div className="mt-1 font-mono-num tabular-nums font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                      {context.liveTempCelsius !== null
                        ? `${context.liveTempCelsius}°C`
                        : tr(lang, 'Offline / N/A', 'ઓફલાઇન', 'ऑफ़लाइन')}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] px-3 py-2.5">
                    <div className="text-[11px] text-[#665E54] dark:text-[#A89E90]">
                      {tr(lang, 'Next Halt', 'આગળનો પડાવ', 'अगला पड़ाव')}
                    </div>
                    <div className="mt-1 font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                      {context.nextRef
                        ? t(context.nextRef.stop.title, lang)
                        : tr(lang, 'Trip Complete', 'પ્રવાસ પૂર્ણ', 'यात्रा पूर्ण')}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] px-3 py-2.5">
                    <div className="text-[11px] text-[#665E54] dark:text-[#A89E90]">
                      {tr(lang, 'Estimated ETA', 'અંદાજિત પહોંચ', 'अनुमानित पहुँच')}
                    </div>
                    <div className="mt-1 font-mono-num tabular-nums font-semibold text-[#2E634D] dark:text-[#6EC29E] truncate">
                      {context.etaClockStr
                        ? `~${context.etaClockStr} · ${context.etaDriveMinutes}m`
                        : tr(lang, 'Arrived', 'પહોંચ્યા', 'पहुँच गए')}
                    </div>
                  </div>
                </div>

                {/* Quick Template Switcher + Customize Action */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#4F473E] dark:text-[#D5CCC0]">
                      {tr(lang, 'Quick Template', 'ઝડપી ટેમ્પલેટ', 'त्वरित टेम्पलेट')}
                      {savedNotice && (
                        <span className="ml-2 text-[#2E634D] dark:text-[#6EC29E] font-semibold">
                          · {tr(lang, 'Saved!', 'સાચવાયું!', 'सहेजा गया!')}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenTemplateEditor}
                      aria-expanded={isCustomizingTemplate}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D3557] dark:text-[#88B4EB] hover:underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {isCustomizingTemplate
                          ? tr(lang, 'Close editor', 'બંધ કરો', 'बंद करें')
                          : hasSavedCustomTemplate
                            ? tr(lang, 'Edit custom', 'કસ્ટમ સુધારો', 'कस्टम बदलें')
                            : tr(lang, 'Customize', 'કસ્ટમાઇઝ', 'कस्टमाइज़')}
                      </span>
                    </button>
                  </div>

                  <div
                    role="group"
                    aria-label={tr(lang, 'Check-in template presets', 'ચેક-ઇન ટેમ્પલેટ્સ', 'चेक-इन टेम्पलेट')}
                    className="grid grid-cols-3 gap-1.5"
                  >
                    {CHECKIN_TEMPLATES.map((tpl) => {
                      const active = templateId === tpl.id;
                      const isTplCustomized = Boolean(
                        customTemplates[`${tpl.id}:${msgLang}`]?.trim(),
                      );
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setTemplateId(tpl.id);
                            setCustomDraft(null);
                          }}
                          aria-pressed={active}
                          className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl border text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#2E634D] dark:bg-[#285A45] text-white border-[#2E634D] dark:border-[#285A45] shadow-2xs'
                              : 'bg-white dark:bg-[#1B1815] text-[#4F473E] dark:text-[#D5CCC0] border-[#D8CDB9] dark:border-[#3A332B] hover:border-[#2E634D]/50 dark:hover:border-[#6EC29E]/50 hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                          }`}
                        >
                          {renderTemplateIcon(tpl.id)}
                          <span className="truncate">{tpl.label[lang]}</span>
                          {isTplCustomized && (
                            <span
                              aria-label={tr(lang, 'Customized', 'કસ્ટમ', 'कस्टम')}
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                active ? 'bg-[#B7E4C7]' : 'bg-[#C4452B] dark:bg-[#F07C62]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Inline Template Format Customizer (saves per template + language) */}
                <AnimatePresence initial={false}>
                  {isCustomizingTemplate && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.16 }}
                      className="overflow-hidden"
                    >
                      <div className="rounded-xl border border-[#C9D9CF] dark:border-[#29493B] bg-[#F2F7F4] dark:bg-[#162921] p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                            {tr(
                              lang,
                              'Edit reusable template format',
                              'કાયમી ટેમ્પલેટ ફોર્મેટ સુધારો',
                              'स्थायी टेम्पलेट फ़ॉर्मेट बदलें',
                            )}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {TEMPLATE_TOKENS.map((token) => (
                              <button
                                key={token}
                                type="button"
                                onClick={() => handleInsertToken(token)}
                                className="px-1.5 py-0.5 rounded bg-white dark:bg-[#1B1815] border border-[#C9D9CF] dark:border-[#29493B] text-[10px] font-mono-num text-[#2E634D] dark:text-[#8CD4B5] hover:bg-[#E4EFE8] dark:hover:bg-[#1F3A2F] transition-colors cursor-pointer"
                              >
                                +{token}
                              </button>
                            ))}
                          </div>
                        </div>

                        <textarea
                          ref={templateEditorRef}
                          rows={4}
                          value={templateEditorDraft}
                          onChange={(e) => setTemplateEditorDraft(e.target.value)}
                          aria-label={tr(
                            lang,
                            'Template format pattern',
                            'ટેમ્પલેટ ફોર્મેટ',
                            'टेम्पलेट फ़ॉर्मेट',
                          )}
                          className="w-full rounded-lg border border-[#C9D9CF] dark:border-[#29493B] bg-white dark:bg-[#1B1815] px-3 py-2 text-xs text-[#1D1A17] dark:text-[#F4EFE6] leading-relaxed focus:outline-2 focus:outline-[#2E634D]"
                        />

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={handleResetCustomTemplate}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>{tr(lang, 'Reset default', 'ડિફોલ્ટ કરો', 'डिफ़ॉल्ट करें')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveCustomTemplate}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E634D] dark:bg-[#285A45] text-white text-xs font-semibold hover:bg-[#24503E] dark:hover:bg-[#326D54] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{tr(lang, 'Save Template', 'ટેમ્પલેટ સાચવો', 'टेम्पलेट सहेजें')}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Change Current Checkpoint Selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkin-stop-select"
                    className="block text-xs font-medium text-[#4F473E] dark:text-[#D5CCC0]"
                  >
                    {tr(
                      lang,
                      'Checkpoint to report from',
                      'કયા પડાવથી મેસેજ મોકલવો છે',
                      'किस पड़ाव से अपडेट भेजें',
                    )}
                  </label>
                  <select
                    id="checkin-stop-select"
                    value={context.currentRef.stop.id}
                    onChange={(e) => {
                      setOverrideStopId(e.target.value);
                      setCustomDraft(null);
                    }}
                    className="w-full h-10 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-2 focus:outline-[#2E634D]"
                  >
                    {context.allStopsFlat.map((item) => (
                      <option key={item.stop.id} value={item.stop.id}>
                        {tr(lang, `Day ${item.dayNumber}`, `દિવસ ${item.dayNumber}`, `दिन ${item.dayNumber}`)} ·{' '}
                        {t(item.stop.title, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Message Language & Add-On Toggles */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label={tr(lang, 'Message language', 'મેસેજની ભાષા', 'संदेश की भाषा')}
                    className="inline-flex items-center p-1 rounded-lg bg-[#EFE8DA] dark:bg-[#231F1B] text-xs font-medium"
                  >
                    {([
                      { id: 'en', label: 'EN' },
                      { id: 'gu', label: 'ગુજરાતી' },
                      { id: 'hi', label: 'हिन्दी' },
                    ] as const).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setMsgLang(item.id);
                          setCustomDraft(null);
                        }}
                        aria-pressed={msgLang === item.id}
                        className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          msgLang === item.id
                            ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] font-semibold shadow-2xs'
                            : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setIncludeProgress((prev) => !prev);
                        setCustomDraft(null);
                      }}
                      aria-pressed={includeProgress}
                      className={`px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        includeProgress
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white border-[#1D3557] dark:border-[#2A4D7D] font-medium'
                          : 'bg-white dark:bg-[#1B1815] text-[#5E564C] dark:text-[#B5AA9B] border-[#D8CDB9] dark:border-[#3A332B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {tr(lang, '+ Progress', '+ પ્રગતિ', '+ प्रगति')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIncludeDriver((prev) => !prev);
                        setCustomDraft(null);
                      }}
                      aria-pressed={includeDriver}
                      className={`px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        includeDriver
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white border-[#1D3557] dark:border-[#2A4D7D] font-medium'
                          : 'bg-white dark:bg-[#1B1815] text-[#5E564C] dark:text-[#B5AA9B] border-[#D8CDB9] dark:border-[#3A332B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {tr(lang, '+ Driver', '+ ડ્રાઇવર', '+ ड्राइवर')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIncludeSunsetHint((prev) => !prev);
                        setCustomDraft(null);
                      }}
                      aria-pressed={includeSunsetHint}
                      className={`px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        includeSunsetHint
                          ? 'bg-[#C4452B] text-white border-[#C4452B] font-medium'
                          : 'bg-white dark:bg-[#1B1815] text-[#5E564C] dark:text-[#B5AA9B] border-[#D8CDB9] dark:border-[#3A332B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {tr(lang, '+ Sunset', '+ સૂર્યાસ્ત', '+ सूर्यास्त')}
                    </button>
                  </div>
                </div>

                {/* Editable Live WhatsApp Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="checkin-message-textarea"
                      className="text-xs font-medium text-[#4F473E] dark:text-[#D5CCC0]"
                    >
                      {tr(
                        lang,
                        'Message Preview (editable)',
                        'મેસેજ પ્રિવ્યૂ (ફેરફાર કરી શકો છો)',
                        'संदेश प्रीव्यू (संपादन योग्य)',
                      )}
                    </label>
                    {(customDraft !== null || overrideStopId !== null) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomDraft(null);
                          setOverrideStopId(null);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>{tr(lang, 'Auto-sync', 'ઓટો-સિંક', 'ऑटो-सिंक')}</span>
                      </button>
                    )}
                  </div>
                  <textarea
                    id="checkin-message-textarea"
                    rows={5}
                    value={activeMessage}
                    onChange={(e) => setCustomDraft(e.target.value)}
                    className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#1D1A17] dark:text-[#F4EFE6] leading-relaxed focus:outline-2 focus:outline-[#2E634D] resize-y"
                  />
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-5 py-3.5 border-t border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] flex flex-wrap items-center gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#1F7A4C] text-white text-xs sm:text-sm font-semibold hover:bg-[#19633D] transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {tr(lang, 'Send on WhatsApp', 'WhatsApp પર મોકલો', 'WhatsApp पर भेजें')}
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] text-xs sm:text-sm font-semibold hover:bg-[#EFEAE0] dark:hover:bg-[#2C2721] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E] shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? tr(lang, 'Copied!', 'કોપી થયું!', 'कॉपी हुआ!')
                      : tr(lang, 'Copy', 'કોપી', 'कॉपी')}
                  </span>
                </button>

                {supportsWebShare && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    aria-label={tr(lang, 'More share options', 'વધુ શેર વિકલ્પો', 'अन्य शेयर विकल्प')}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2721] transition-colors shrink-0 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
