import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Coffee,
  MapPin,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { formatCountdownTimer, useBreakTimer } from '../../application/hooks/useBreakTimer';
import { TODDLER_ACTIVITIES, UI_COPY, t, tr } from '../../data/tripData';
import type {
  CustomBreakCategory,
  CustomBreakPreset,
  CustomRoadTripActivity,
  Lang,
  RoadTripActivityMode,
} from '../../types/trip';
import { CaricatureAvatar } from '../Caricatures';

const TIMER_PRESETS_MIN = [30, 45, 60];

function parseMinutesFromDurationText(text: string): number | null {
  const match = /(\d{1,3})/.exec(text);
  if (!match) return null;
  const val = Number.parseInt(match[1], 10);
  return Number.isFinite(val) && val > 0 && val <= 240 ? val : null;
}

interface BreakTimerAndGamesTabProps {
  lang: Lang;
  timer: ReturnType<typeof useBreakTimer>;
  customBreaks: CustomBreakPreset[];
  onAddCustomBreak: (input: {
    label: string;
    minutes: number;
    category: CustomBreakCategory;
  }) => CustomBreakPreset;
  onRemoveCustomBreak: (id: string) => void;
  customActivities: CustomRoadTripActivity[];
  onAddCustomActivity: (input: {
    mode: RoadTripActivityMode;
    title: string;
    durationMinutes: number;
    description: string;
    bestForDay: string;
  }) => CustomRoadTripActivity;
  onRemoveCustomActivity: (id: string) => void;
}

export function BreakTimerAndGamesTab({
  lang,
  timer,
  customBreaks,
  onAddCustomBreak,
  onRemoveCustomBreak,
  customActivities,
  onAddCustomActivity,
  onRemoveCustomActivity,
}: BreakTimerAndGamesTabProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activityFilter, setActivityFilter] = useState<'all' | RoadTripActivityMode>('all');

  const [showCustomTimerForm, setShowCustomTimerForm] = useState(false);
  const [newTimerCategory, setNewTimerCategory] = useState<CustomBreakCategory>('halt');
  const [newTimerLabel, setNewTimerLabel] = useState('');
  const [newTimerMinutes, setNewTimerMinutes] = useState('20');
  const [recentlyAddedBreakId, setRecentlyAddedBreakId] = useState<string | null>(null);

  const [showCustomActivityForm, setShowCustomActivityForm] = useState(false);
  const [newActMode, setNewActMode] = useState<RoadTripActivityMode>('halt');
  const [newActTitle, setNewActTitle] = useState('');
  const [newActMinutes, setNewActMinutes] = useState('25');
  const [newActBestDay, setNewActBestDay] = useState('Day 1');
  const [newActDesc, setNewActDesc] = useState('');
  const [newActSyncTimer, setNewActSyncTimer] = useState(true);
  const [recentlyAddedActivityId, setRecentlyAddedActivityId] = useState<string | null>(null);

  useEffect(() => {
    if (!recentlyAddedBreakId) return;
    const timeout = window.setTimeout(() => setRecentlyAddedBreakId(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [recentlyAddedBreakId]);

  useEffect(() => {
    if (!recentlyAddedActivityId) return;
    const timeout = window.setTimeout(() => setRecentlyAddedActivityId(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [recentlyAddedActivityId]);

  const handleSaveCustomBreak = (autoStart: boolean) => {
    const parsedMins = Number.parseInt(newTimerMinutes, 10);
    const safeMins = Number.isFinite(parsedMins) ? Math.max(1, Math.min(240, parsedMins)) : 20;
    const defaultLabel =
      newTimerCategory === 'halt'
        ? tr(lang, 'Custom Halt', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट')
        : tr(lang, 'Custom Break', 'કસ્ટમ બ્રેક', 'कस्टम ब्रेक');
    const created = onAddCustomBreak({
      label: newTimerLabel.trim() || defaultLabel,
      minutes: safeMins,
      category: newTimerCategory,
    });
    setRecentlyAddedBreakId(created.id);
    timer.loadTimer(created.minutes, {
      id: created.id,
      label: created.label,
      category: created.category,
      autoStart,
    });
    setNewTimerLabel('');
    setNewTimerMinutes('20');
    setShowCustomTimerForm(false);
  };

  const handleSubmitCustomActivity = (e: FormEvent) => {
    e.preventDefault();
    const title = newActTitle.trim();
    if (!title) return;
    const parsedMins = Number.parseInt(newActMinutes, 10);
    const safeMins = Number.isFinite(parsedMins) ? Math.max(1, Math.min(360, parsedMins)) : 25;
    const created = onAddCustomActivity({
      mode: newActMode,
      title,
      durationMinutes: safeMins,
      description: newActDesc.trim(),
      bestForDay: newActBestDay.trim() || tr(lang, 'Any Day', 'કોઈપણ દિવસ', 'किसी भी दिन'),
    });
    setRecentlyAddedActivityId(created.id);

    if (newActSyncTimer && (newActMode === 'tea_break' || newActMode === 'halt')) {
      const preset = onAddCustomBreak({
        label: created.title,
        minutes: Math.min(240, created.durationMinutes),
        category: created.mode === 'halt' ? 'halt' : 'break',
      });
      setRecentlyAddedBreakId(preset.id);
      timer.loadTimer(preset.minutes, {
        id: preset.id,
        label: preset.label,
        category: preset.category,
        autoStart: false,
      });
    }

    setNewActTitle('');
    setNewActMinutes('25');
    setNewActDesc('');
    setShowCustomActivityForm(false);
  };

  const combinedActivities = useMemo(() => {
    const customList = customActivities.map((act) => ({
      id: act.id,
      mode: act.mode,
      isCustom: true as const,
      title: act.title,
      durationLabel: `${act.durationMinutes} ${tr(lang, 'min', 'મિનિટ', 'मिनट')}`,
      durationMinutes: act.durationMinutes,
      description: act.description,
      bestForDay: act.bestForDay,
    }));

    const builtinList = TODDLER_ACTIVITIES.map((act) => {
      const durationStr = t(act.duration, lang);
      return {
        id: act.id,
        mode: act.mode as RoadTripActivityMode,
        isCustom: false as const,
        title: t(act.title, lang),
        durationLabel: durationStr,
        durationMinutes: parseMinutesFromDurationText(t(act.duration, 'en')),
        description: t(act.description, lang),
        bestForDay: t(act.bestForDay, lang),
      };
    });

    const merged = [...customList, ...builtinList];
    if (activityFilter === 'all') return merged;
    return merged.filter((a) => a.mode === activityFilter);
  }, [activityFilter, customActivities, lang]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Interactive 30 / 45 / 60 min + Custom Break & Halt Countdown Timer */}
      <div className="lg:col-span-5 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C97D20] dark:text-[#F4B972] mb-2">
              <Timer className="w-4 h-4" />
              <span>{tr(lang, 'Tea & Rest Pacing', 'ચા અને આરામ સમય', 'चाय और आराम समय')}</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.helpers.timerTitle, lang)}
            </h3>
          </div>
          <CaricatureAvatar role="toddler" lang={lang} size={60} animate variant="sticker" showCornerBadge tilt={-4} />
        </div>
        <p className="mt-2 text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
          {t(UI_COPY.helpers.timerDesc, lang)}
        </p>

        {/* Built-in Preset Selector */}
        <div className="mt-5 flex items-center gap-2">
          {TIMER_PRESETS_MIN.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => timer.selectPreset(mins)}
              className={`flex-1 py-2 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                timer.activeTimerId === `builtin-${mins}`
                  ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] border-[#1D3557] dark:border-[#2A4D7D]'
                  : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] border-[#E4DBCB] dark:border-[#302A24] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
              }`}
            >
              {mins} {tr(lang, 'min', 'મિ', 'मि')}
            </button>
          ))}
        </div>

        {/* Saved Custom Break & Halt Presets */}
        {customBreaks.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <AnimatePresence initial={false}>
              {customBreaks.map((cb) => {
                const isSelected = timer.activeTimerId === cb.id;
                const isNewlyAdded = cb.id === recentlyAddedBreakId;
                const isHalt = cb.category === 'halt';
                return (
                  <motion.div
                    key={cb.id}
                    layout={prefersReducedMotion ? false : 'position'}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.88, y: 8 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.86, y: -4 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : { type: 'spring', stiffness: 360, damping: 24 }
                    }
                    className={`inline-flex items-center rounded-lg border text-xs transition-all ${
                      isSelected
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] border-[#1D3557] dark:border-[#2A4D7D] shadow-xs'
                        : isHalt
                          ? 'bg-[#F3F8F5] dark:bg-[#162921] text-[#1D1A17] dark:text-[#F4EFE6] border-[#B8D8C6] dark:border-[#29493B]'
                          : 'bg-[#FFF9EE] dark:bg-[#2B2112] text-[#1D1A17] dark:text-[#F4EFE6] border-[#E7C686] dark:border-[#4D3B1D]'
                    } ${
                      isNewlyAdded
                        ? isHalt
                          ? 'ring-2 ring-[#2E634D]/40 dark:ring-[#6EC29E]/40'
                          : 'ring-2 ring-[#C97D20]/45 dark:ring-[#F4B972]/45'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        timer.loadTimer(cb.minutes, {
                          id: cb.id,
                          label: cb.label,
                          category: cb.category,
                          autoStart: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isHalt ? 'bg-[#2E634D] dark:bg-[#6EC29E]' : 'bg-[#C97D20] dark:bg-[#F4B972]'
                        } ${isNewlyAdded && !prefersReducedMotion ? 'animate-pulse' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="font-medium max-w-[140px] truncate">{cb.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase tracking-wide ${
                          isSelected
                            ? 'bg-white/15 text-[#FAF8F4]'
                            : isHalt
                              ? 'bg-[#E3EFE8] dark:bg-[#1F3A2F] text-[#234E3C] dark:text-[#8CD4B5]'
                              : 'bg-[#FDF0D5] dark:bg-[#3A2C16] text-[#8A4F0B] dark:text-[#F4C983]'
                        }`}
                      >
                        {isHalt
                          ? tr(lang, 'Halt', 'હોલ્ટ', 'हॉल्ट')
                          : tr(lang, 'Break', 'બ્રેક', 'ब्रेक')}
                      </span>
                      <span className="font-mono-num opacity-80">{cb.minutes}m</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveCustomBreak(cb.id);
                        if (timer.activeTimerId === cb.id) {
                          timer.selectPreset(45);
                        }
                      }}
                      aria-label={tr(
                        lang,
                        `Remove ${cb.label}`,
                        `${cb.label} હટાવો`,
                        `${cb.label} हटाएं`,
                      )}
                      className={`pr-2 pl-1 py-1.5 opacity-70 hover:opacity-100 cursor-pointer ${
                        isSelected ? 'text-[#FAF8F4]' : 'text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62]'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Add Custom Break / Halt Preset Trigger & Inline Drawer */}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowCustomTimerForm((v) => !v)}
            aria-expanded={showCustomTimerForm}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C97D20] dark:hover:text-[#F4B972] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {showCustomTimerForm
                ? tr(lang, 'Close custom timer', 'કસ્ટમ ટાઇમર બંધ કરો', 'कस्टम टाइमर बंद करें')
                : tr(
                    lang,
                    'Add Custom Break / Halt Timer',
                    'કસ્ટમ બ્રેક / હોલ્ટ ટાઇમર ઉમેરો',
                    'कस्टम ब्रेक / हॉल्ट टाइमर जोड़ें',
                  )}
            </span>
          </button>

          {showCustomTimerForm && (
            <div className="mt-3 p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] space-y-3">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    {
                      id: 'break',
                      label: tr(lang, 'Tea / Rest Break', 'ચા / આરામ બ્રેક', 'चाय / आराम ब्रेक'),
                    },
                    {
                      id: 'halt',
                      label: tr(lang, 'Route / Sight Halt', 'રૂટ / વિરામ હોલ્ટ', 'रूट / पड़ाव हॉल्ट'),
                    },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewTimerCategory(cat.id)}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      newTimerCategory === cat.id
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white border-[#1D3557] dark:border-[#2A4D7D]'
                        : 'bg-white dark:bg-[#1B1815] text-[#5E564C] dark:text-[#B5AA9B] border-[#E4DBCB] dark:border-[#3A332B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newTimerLabel}
                  onChange={(e) => setNewTimerLabel(e.target.value)}
                  maxLength={60}
                  placeholder={tr(
                    lang,
                    newTimerCategory === 'halt' ? 'Halt name (e.g. Rapar)' : 'Break name (e.g. Chai)',
                    newTimerCategory === 'halt' ? 'હોલ્ટ નામ (જેમ કે, રાપર)' : 'બ્રેક નામ (જેમ કે, ચા)',
                    newTimerCategory === 'halt' ? 'हॉल्ट नाम (जैसे, रापर)' : 'ब्रेक नाम (जैसे, चाय)',
                  )}
                  aria-label={tr(lang, 'Custom break or halt name', 'કસ્ટમ બ્રેક અથવા હોલ્ટ નામ', 'कस्टम ब्रेक या हॉल्ट का नाम')}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={newTimerMinutes}
                    onChange={(e) => setNewTimerMinutes(e.target.value)}
                    aria-label={tr(lang, 'Duration in minutes', 'સમયગાળો મિનિટમાં', 'अवधि मिनट में')}
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-mono-num font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                    {tr(lang, 'min', 'મિ', 'मि')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {[15, 20, 75, 90].map((quickMin) => (
                    <button
                      key={quickMin}
                      type="button"
                      onClick={() => setNewTimerMinutes(String(quickMin))}
                      className="px-2 py-1 rounded border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-[10px] font-mono-num text-[#5E564C] dark:text-[#B5AA9B] hover:border-[#1D3557] dark:hover:border-[#88B4EB] hover:text-[#1D3557] dark:hover:text-[#88B4EB] cursor-pointer"
                    >
                      {quickMin}m
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSaveCustomBreak(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#1D3557] dark:border-[#88B4EB] text-[#1D3557] dark:text-[#88B4EB] text-xs font-semibold hover:bg-[#EAEFF5] dark:hover:bg-[#1E2E42] transition-colors cursor-pointer"
                  >
                    {tr(lang, 'Save Preset', 'સેવ કરો', 'सेव करें')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveCustomBreak(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#C97D20] text-white text-xs font-semibold hover:bg-[#B06B18] transition-colors cursor-pointer"
                  >
                    {tr(lang, 'Save & Start', 'સેવ અને શરૂ', 'सेव व शुरू')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Large Monospace Countdown Display */}
        <div className="my-5 py-6 px-4 rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EAE2D3] dark:border-[#302A24] text-center">
          {timer.activeTimerLabel && (
            <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB]">
              {timer.activeTimerCategory === 'halt' ? (
                <MapPin className="w-3 h-3 text-[#2E634D] dark:text-[#6EC29E]" />
              ) : (
                <Coffee className="w-3 h-3 text-[#C97D20] dark:text-[#F4B972]" />
              )}
              <span className="truncate max-w-[200px]">{timer.activeTimerLabel}</span>
              <span className="font-mono-num text-[#847A6D] dark:text-[#9A9083]">· {timer.presetMinutes}m</span>
            </div>
          )}
          <div className="font-mono-num text-5xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
            {formatCountdownTimer(timer.secondsLeft)}
          </div>
          <p className="mt-2 text-xs text-[#847A6D] dark:text-[#9A9083]">
            {timer.secondsLeft === 0
              ? tr(
                  lang,
                  'Break complete — ready to continue!',
                  'બ્રેક પૂર્ણ — હવે આગળ વધવાનો સમય!',
                  'ब्रेक पूरा हुआ — अब आगे चलने का समय!',
                )
              : timer.timerRunning
                ? tr(
                    lang,
                    'Enjoy hot chai & a relaxing stretch…',
                    'ગરમ ચા અને આરામદાયક બ્રેક માણો…',
                    'गरम चाय और सुकून भरे ब्रेक का आनंद लें…',
                  )
                : tr(
                    lang,
                    'Ready for your next highway halt',
                    'આગામી હાઇવે બ્રેક માટે તૈયાર',
                    'अगले हाईवे ब्रेक के लिए तैयार',
                  )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={timer.toggleRunning}
            disabled={timer.secondsLeft === 0}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C97D20] text-white text-sm font-medium hover:bg-[#B06B18] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {timer.timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{t(timer.timerRunning ? UI_COPY.helpers.pause : UI_COPY.helpers.start, lang)}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              timer.loadTimer(timer.presetMinutes, {
                id: timer.activeTimerId,
                label: timer.activeTimerLabel,
                category: timer.activeTimerCategory,
                autoStart: false,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-sm font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t(UI_COPY.helpers.reset, lang)}</span>
          </button>
        </div>
      </div>

      {/* Toddler Energy-Burn & Custom Break/Halt Activity Playbook */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-lg border border-[#E4DBCB] dark:border-[#302A24]">
            {(
              [
                { id: 'all', label: t(UI_COPY.helpers.activityModes.all, lang) },
                { id: 'tea_break', label: t(UI_COPY.helpers.activityModes.tea_break, lang) },
                {
                  id: 'halt',
                  label: tr(lang, 'Custom Halts', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट'),
                },
                { id: 'in_car', label: t(UI_COPY.helpers.activityModes.in_car, lang) },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActivityFilter(mode.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activityFilter === mode.id
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCustomActivityForm((v) => !v)}
            aria-expanded={showCustomActivityForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
          >
            {showCustomActivityForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>
              {showCustomActivityForm
                ? tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')
                : tr(
                    lang,
                    'Add Custom Break / Halt',
                    'કસ્ટમ બ્રેક / હોલ્ટ ઉમેરો',
                    'कस्टम ब्रेक / हॉल्ट जोड़ें',
                  )}
            </span>
          </button>
        </div>

        {showCustomActivityForm && (
          <form
            onSubmit={handleSubmitCustomActivity}
            className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#D8CDB9] dark:border-[#302A24] p-5 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {tr(
                  lang,
                  'Add Custom Break, Halt, or Activity',
                  'કસ્ટમ બ્રેક, હોલ્ટ અથવા પ્રવૃત્તિ ઉમેરો',
                  'कस्टम ब्रेक, हॉल्ट या गतिविधि जोड़ें',
                )}
              </h4>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
                {(
                  [
                    {
                      id: 'halt',
                      label: tr(lang, 'Route Halt', 'રૂટ હોલ્ટ', 'रूट हॉल्ट'),
                    },
                    {
                      id: 'tea_break',
                      label: tr(lang, 'Tea Break', 'ચા બ્રેક', 'चाय ब्रेक'),
                    },
                    {
                      id: 'in_car',
                      label: tr(lang, 'In-Car Activity', 'કાર પ્રવૃત્તિ', 'कार गतिविधि'),
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setNewActMode(opt.id);
                      setNewActSyncTimer(opt.id !== 'in_car');
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      newActMode === opt.id
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white'
                        : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                  {tr(lang, 'Break / Halt Title *', 'બ્રેક / હોલ્ટનું નામ *', 'ब्रेक / हॉल्ट का नाम *')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newActTitle}
                  onChange={(e) => setNewActTitle(e.target.value)}
                  placeholder={tr(
                    lang,
                    'e.g., Bhujodia Craft Halt or Halvad Chai Stop',
                    'દા.ત., ભુજોડિયા ક્રાફ્ટ હોલ્ટ અથવા હળવદ ચા બ્રેક',
                    'उदा., भुजोडिया क्राफ़्ट हॉल्ट या हलवद चाय स्टॉप',
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                  {tr(lang, 'Minutes', 'મિનિટ', 'मिनट')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={newActMinutes}
                  onChange={(e) => setNewActMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                  {tr(lang, 'Day / Leg', 'દિવસ / રૂટ', 'दिन / मार्ग')}
                </label>
                <input
                  type="text"
                  maxLength={48}
                  value={newActBestDay}
                  onChange={(e) => setNewActBestDay(e.target.value)}
                  placeholder="Day 1 · NH-27"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
              </div>

              <div className="sm:col-span-12">
                <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                  {tr(lang, 'Notes / Activity Plan (optional)', 'નોંધ / પ્રવૃત્તિ વિગત (વૈકલ્પિક)', 'नोट्स / विवरण (वैकल्पिक)')}
                </label>
                <textarea
                  rows={2}
                  maxLength={320}
                  value={newActDesc}
                  onChange={(e) => setNewActDesc(e.target.value)}
                  placeholder={tr(
                    lang,
                    'Tea, fruit snack, stretch legs, or nearby restroom stop…',
                    'ચા, ફળોનો નાસ્તો, થોડું ચાલવું અથવા વોશરૂમ બ્રેક…',
                    'चाय, फल-नाश्ता, थोड़ा टहलना या रेस्टरूम ब्रेक…',
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] resize-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {newActMode !== 'in_car' ? (
                <label className="inline-flex items-center gap-2 text-xs text-[#5E564C] dark:text-[#B5AA9B] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newActSyncTimer}
                    onChange={(e) => setNewActSyncTimer(e.target.checked)}
                    className="rounded border-[#C8BEB0] dark:border-[#4A4137] text-[#1D3557] focus:ring-[#1D3557]"
                  />
                  <span>
                    {tr(
                      lang,
                      'Also add to Break Timer presets',
                      'બ્રેક ટાઇમર પ્રીસેટમાં પણ ઉમેરો',
                      'ब्रेक टाइमर प्रीसेट में भी जोड़ें',
                    )}
                  </span>
                </label>
              ) : (
                <span />
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C97D20] text-white text-xs font-semibold hover:bg-[#B06B18] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Add to Playbook', 'પ્લેબુકમાં ઉમેરો', 'प्लेबुक में जोड़ें')}</span>
              </button>
            </div>
          </form>
        )}

        {combinedActivities.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] p-8 text-center space-y-3">
            <MapPin className="w-6 h-6 text-[#2E634D] dark:text-[#6EC29E] mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'No custom halts added yet.',
                'હજુ સુધી કોઈ કસ્ટમ હોલ્ટ ઉમેરાયો નથી.',
                'अभी तक कोई कस्टम हॉल्ट नहीं जोड़ा गया है।',
              )}
            </p>
            <p className="text-xs text-[#665E54] dark:text-[#A89E90] max-w-md mx-auto">
              {tr(
                lang,
                'Save highway chai halts, temple breaks, or scenic photo stops and load them into the Break Timer in one tap.',
                'હાઇવે ચા બ્રેક, મંદિર વિરામ અથવા ફોટો સ્ટોપ્સ ઉમેરો અને એક ક્લિકમાં ટાઇમરમાં શરૂ કરો.',
                'हाईवे चाय ब्रेक, मंदिर विराम या फ़ोटो स्टॉप जोड़ें और एक टैप में टाइमर में लोड करें।',
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setNewActMode('halt');
                setNewActSyncTimer(true);
                setShowCustomActivityForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-white text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {tr(lang, 'Add First Custom Halt', 'પહેલો કસ્ટમ હોલ્ટ ઉમેરો', 'पहला कस्टम हॉल्ट जोड़ें')}
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnimatePresence initial={false}>
              {combinedActivities.map((act) => {
                const isNewlyAdded = act.id === recentlyAddedActivityId;
                const badgeMeta =
                  act.mode === 'halt'
                    ? {
                        icon: MapPin,
                        textClass: 'text-[#234E3C] dark:text-[#8CD4B5]',
                        cardClass: 'bg-[#F3F8F5] dark:bg-[#162921] border-[#B9D5C6] dark:border-[#29493B]',
                        ringClass: 'ring-2 ring-[#2E634D]/40 dark:ring-[#6EC29E]/40',
                        label: tr(lang, 'Custom Halt', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट'),
                      }
                    : act.mode === 'tea_break'
                      ? {
                          icon: Coffee,
                          textClass: 'text-[#8A4F0B] dark:text-[#F4B972]',
                          cardClass: 'bg-[#FFFBF4] dark:bg-[#2B2112] border-[#E5C996] dark:border-[#4D3B1D]',
                          ringClass: 'ring-2 ring-[#C97D20]/45 dark:ring-[#F4B972]/45',
                          label: act.isCustom
                            ? tr(lang, 'Custom Break', 'કસ્ટમ બ્રેક', 'कस्टम ब्रेक')
                            : t(UI_COPY.helpers.activityModes.tea_break, lang),
                        }
                      : {
                          icon: Sparkles,
                          textClass: 'text-[#1D3557] dark:text-[#88B4EB]',
                          cardClass: 'bg-[#F7F9FC] dark:bg-[#1E2E42] border-[#C5D2E0] dark:border-[#2B405D]',
                          ringClass: 'ring-2 ring-[#1D3557]/35 dark:ring-[#88B4EB]/40',
                          label: t(UI_COPY.helpers.activityModes.in_car, lang),
                        };
                const BadgeIcon = badgeMeta.icon;

                return (
                  <motion.div
                    key={act.id}
                    layout={prefersReducedMotion ? false : 'position'}
                    initial={
                      act.isCustom && !prefersReducedMotion
                        ? { opacity: 0, y: 16, scale: 0.96 }
                        : false
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.94, y: -8 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : { type: 'spring', stiffness: 320, damping: 25, mass: 0.75 }
                    }
                    className={`rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 ${
                      act.isCustom ? badgeMeta.cardClass : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24]'
                    } ${isNewlyAdded ? badgeMeta.ringClass : ''}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#847A6D] dark:text-[#9A9083] mb-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                          <span className={`inline-flex items-center gap-1 font-semibold ${badgeMeta.textClass}`}>
                            <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{badgeMeta.label}</span>
                          </span>
                          {act.isCustom && !isNewlyAdded && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#5E564C] dark:text-[#B5AA9B] font-medium">
                                {tr(lang, 'Custom', 'કસ્ટમ', 'कस्टम')}
                              </span>
                            </>
                          )}
                          {isNewlyAdded && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold uppercase tracking-wide text-[#C4452B] dark:text-[#F07C62] text-[11px]">
                                {tr(lang, 'New', 'નવું', 'नया')}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num font-medium">{act.durationLabel}</span>
                          {act.isCustom && (
                            <button
                              type="button"
                              onClick={() => onRemoveCustomActivity(act.id)}
                              aria-label={tr(
                                lang,
                                `Delete ${act.title}`,
                                `${act.title} હટાવો`,
                                `${act.title} हटाएं`,
                              )}
                              className="p-1 rounded text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:bg-[#FDF3EF] dark:hover:bg-[#2E1814] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                        {act.title}
                      </h4>
                      {act.description && (
                        <p className="mt-2 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                          {act.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-num text-[#847A6D] dark:text-[#9A9083] truncate">
                        {act.bestForDay}
                      </span>
                      {act.durationMinutes !== null && (
                        <button
                          type="button"
                          onClick={() =>
                            timer.loadTimer(act.durationMinutes as number, {
                              id: act.id,
                              label: act.title,
                              category: act.mode === 'halt' ? 'halt' : 'break',
                              autoStart: false,
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C97D20] dark:hover:text-[#F4B972] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Timer className="w-3 h-3" />
                          <span>{tr(lang, 'Load in Timer', 'ટાઇમરમાં મૂકો', 'टाइमर में लगाएं')}</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
