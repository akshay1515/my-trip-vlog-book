import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BookmarkPlus,
  Check,
  Compass,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import {
  companionGateway,
  type CompanionGuideReply,
} from '../infrastructure/api/companionGateway';
import type {
  DriverId,
  Lang,
  TripDay,
  TripMeta,
  TripStop,
  VehicleProfile,
} from '../types/trip';

interface KutchCompanionPanelProps {
  lang: Lang;
  activeDay: TripDay;
  activeStop: TripStop | null;
  activeDriver: DriverId;
  activeVehicle: VehicleProfile;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
  onSaveToDayNote: (dayNumber: number, appendedNote: string) => void;
}

export function KutchCompanionPanel({
  lang,
  activeDay,
  activeStop,
  activeDriver,
  activeVehicle,
  tripMeta,
  isKutchTrip = true,
  onSaveToDayNote,
}: KutchCompanionPanelProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<CompanionGuideReply | null>(null);
  const [savedToNote, setSavedToNote] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const lastQueryRef = useRef<{ prompt: string; quickIdx?: number; lang: Lang } | null>(null);

  const stopTitle = activeStop ? t(activeStop.title, lang) : t(activeDay.title, lang);
  const stopSubtitle = activeStop ? t(activeStop.subtitle, lang) : t(activeDay.routeSummary, lang);

  const quickPrompts = useMemo(
    () =>
      isKutchTrip
        ? [
            {
              label: tr(lang, 'Heritage story', 'વારસાની વાર્તા', 'विरासत की कहानी'),
              prompt: tr(
                lang,
                `Tell my family the fascinating history and cultural heritage story of ${stopTitle}, in simple engaging words for grandparents and a toddler.`,
                `${stopTitle} નો રસપ્રદ ઇતિહાસ અને સાંસ્કૃતિક વારસાની વાર્તા વડીલો અને નાનકડી દીકરીને ગમે તેવી સરળ ગુજરાતીમાં કહો.`,
                `${stopTitle} का रोचक इतिहास और सांस्कृतिक विरासत की कहानी बड़ों और नन्ही बच्ची के लिए सरल हिन्दी में बताएँ।`,
              ),
            },
            {
              label: tr(lang, 'Elders & baby comfort', 'વડીલો અને બેબી ટિપ્સ', 'बुजुर्ग व बेबी टिप्स'),
              prompt: tr(
                lang,
                `What are the best shaded spots, clean restroom stops, minimal walking routes for grandparents, and toddler comfort tips at ${stopTitle}?`,
                `${stopTitle} ખાતે વડીલો માટે છાંયડાવાળી જગ્યા, સ્વચ્છ વોશરૂમ, ઓછું ચાલવાનો રસ્તો અને નાનકડી દીકરી માટે આરામની ખાસ ટિપ્સ જણાવો.`,
                `${stopTitle} पर बड़ों के लिए छायादार जगह, साफ़ वॉशरूम, कम पैदल चलने का रास्ता और नन्ही बच्ची के आराम की खास सलाह बताएँ।`,
              ),
            },
            {
              label: tr(lang, 'Kutchi phrase & food', 'કચ્છી બોલી અને નાસ્તો', 'कच्छी बोली व स्वाद'),
              prompt: tr(
                lang,
                `Teach us one warm Kutchi or Gujarati phrase for ${stopTitle} plus a safe, family-friendly local snack nearby.`,
                `${stopTitle} માટે એક મીઠો કચ્છી કે ગુજરાતી શબ્દ/વાક્ય શીખવો અને આસપાસ પરિવાર સાથે ખાઈ શકાય તેવો સુરક્ષિત સ્થાનિક નાસ્તો સૂચવો.`,
                `${stopTitle} के लिए एक प्यारा कच्छी या गुजराती वाक्यांश सिखाएँ और आसपास परिवार के साथ खाने लायक सुरक्षित स्थानीय नाश्ता बताएँ।`,
              ),
            },
            {
              label: tr(lang, 'Sunset & timing', 'સૂર્યાસ્ત અને સમય', 'सूर्यास्त व समय'),
              prompt: tr(
                lang,
                `What is the best time of day and photography angle at ${stopTitle} during December without overtiring elders or our toddler?`,
                `ડિસેમ્બરમાં વડીલો કે નાનકી થાકે નહીં તે રીતે ${stopTitle} ની મુલાકાત અને ફોટોગ્રાફી માટે શ્રેષ્ઠ સમય અને ખૂણો કયો છે?`,
                `दिसंबर में बड़ों या नन्ही को थकाए बिना ${stopTitle} घूमने और फ़ोटोग्राफ़ी के लिए सबसे अच्छा समय और जगह कौन-सी है?`,
              ),
            },
          ]
        : [
            {
              label: tr(lang, 'Place highlights', 'મુખ્ય આકર્ષણો', 'मुख्य आकर्षण'),
              prompt: `What are the top highlights, hidden gems, and must-know context for ${stopTitle} (${tripMeta?.destination || 'our trip'})?`,
            },
            {
              label: tr(lang, 'Local food & stops', 'સ્થાનિક ભોજન', 'स्थानीय भोजन व पड़ाव'),
              prompt: `Recommend great local dishes, clean rest stops, and reliable cafes near ${stopTitle}.`,
            },
            {
              label: tr(lang, 'Local phrase & tip', 'સ્થાનિક બોલી અને ટિપ્સ', 'स्थानीय वाक्यांश व टिप्स'),
              prompt: `Share one useful local greeting/phrase for ${tripMeta?.destination || stopTitle} plus parking or entry advice.`,
            },
            {
              label: tr(lang, 'Best timing & photo spots', 'શ્રેષ્ઠ સમય', 'सही समय व फ़ोटो स्पॉट'),
              prompt: `What is the ideal arrival time, crowd tip, and sunset or photography angle around ${stopTitle}?`,
            },
          ],
    [isKutchTrip, lang, stopTitle, tripMeta?.destination],
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const askCompanion = async (promptText: string, quickIdx?: number) => {
    const clean = promptText.trim();
    if (clean.length < 3 || loading) return;

    stopSpeech();
    setLoading(true);
    setError(null);
    setSavedToNote(false);
    lastQueryRef.current = { prompt: clean, quickIdx, lang };

    try {
      const result = await companionGateway.ask({
        question: clean,
        lang,
        dayNumber: activeDay.dayNumber,
        dayTitle: t(activeDay.title, lang),
        stopTitle,
        stopSubtitle,
        cngStatus: activeDay.cngStatus,
        activeDriver,
        vehicleName: activeVehicle.name,
        tripTitle: tripMeta?.title,
        destination: tripMeta?.destination,
        crewSummary: tripMeta?.crewSummary,
        isKutchTrip,
      });
      setReply(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr(
              lang,
              'Could not reach Travel AI Companion right now.',
              'હાલમાં AI ગાઇડ ઉપલબ્ધ નથી.',
              'अभी AI गाइड उपलब्ध नहीं है।',
            ),
      );
    } finally {
      setLoading(false);
    }
  };

  // If the app language changes while a companion response is already open, refresh it in the new language
  useEffect(() => {
    const prev = lastQueryRef.current;
    if (!prev || prev.lang === lang || !reply) return;
    const nextPrompt =
      prev.quickIdx !== undefined && quickPrompts[prev.quickIdx]
        ? quickPrompts[prev.quickIdx].prompt
        : prev.prompt;
    if (prev.quickIdx !== undefined) {
      setQuestion(nextPrompt);
    }
    lastQueryRef.current = { prompt: nextPrompt, quickIdx: prev.quickIdx, lang };
    stopSpeech();
    setLoading(true);
    setError(null);
    void companionGateway
      .ask({
        question: nextPrompt,
        lang,
        dayNumber: activeDay.dayNumber,
        dayTitle: t(activeDay.title, lang),
        stopTitle,
        stopSubtitle,
        cngStatus: activeDay.cngStatus,
        activeDriver,
        vehicleName: activeVehicle.name,
        tripTitle: tripMeta?.title,
        destination: tripMeta?.destination,
        crewSummary: tripMeta?.crewSummary,
        isKutchTrip,
      })
      .then((res) => setReply(res))
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askCompanion(question);
  };

  const handleToggleSpeech = () => {
    if (!reply || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${reply.headline}. ${reply.answer} ${reply.heritageStory} ${reply.familyTip}`,
    );
    utterance.lang = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveToNote = () => {
    if (!reply) return;
    const text = `[${stopTitle}] ${reply.headline} — ${reply.heritageStory}`;
    onSaveToDayNote(activeDay.dayNumber, text);
    setSavedToNote(true);
    window.setTimeout(() => setSavedToNote(false), 2600);
  };

  return (
    <section
      id="companion"
      className="relative py-8 lg:py-10 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#F5F1E9]/60 dark:bg-[#15120F]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#C4452B] dark:text-[#F07C62] mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {tr(
                    lang,
                    'AI Travel Companion & Heritage Guide',
                    'AI પ્રવાસ સાથી અને વારસા ગાઇડ',
                    'AI यात्रा साथी व विरासत गाइड',
                  )}
                </span>
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {tr(
                  lang,
                  `Ask about ${stopTitle}`,
                  `${stopTitle} વિશે પૂછો`,
                  `${stopTitle} के बारे में पूछें`,
                )}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                {isKutchTrip
                  ? tr(
                      lang,
                      `Day ${activeDay.dayNumber} live context · tailored for grandparents, toddler comfort, and Kutch heritage.`,
                      `દિવસ ${activeDay.dayNumber} લાઇવ સંદર્ભ · વડીલો, નાનકી અને કચ્છના વારસા મુજબ જવાબ.`,
                      `दिन ${activeDay.dayNumber} लाइव संदर्भ · बड़ों, नन्ही और कच्छ की विरासत के अनुसार जवाब।`,
                    )
                  : tr(
                      lang,
                      `Day ${activeDay.dayNumber} live context · tailored for ${tripMeta?.destination || 'your route'} (${tripMeta?.crewSummary || 'travel crew'}).`,
                      `દિવસ ${activeDay.dayNumber} લાઇવ સંદર્ભ · ${tripMeta?.destination || 'તમારા પ્રવાસ'} માટે મદદરૂપ માર્ગદર્શન.`,
                      `दिन ${activeDay.dayNumber} लाइव संदर्भ · ${tripMeta?.destination || 'आपकी यात्रा'} के लिए उपयोगी गाइड।`,
                    )}
              </p>
            </div>
          </div>

          {/* 1-Tap Context Prompts */}
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                disabled={loading}
                onClick={() => {
                  setQuestion(item.prompt);
                  void askCompanion(item.prompt, idx);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD2BA] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:border-[#1D3557]/50 dark:hover:border-[#88B4EB]/50 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Question Form */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="companion-question" className="sr-only">
              {tr(lang, 'Ask your travel question', 'તમારો પ્રશ્ન લખો', 'अपना प्रश्न लिखें')}
            </label>
            <input
              id="companion-question"
              type="text"
              maxLength={450}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={tr(
                lang,
                isKutchTrip
                  ? `Ask about ${stopTitle}, Dholavira history, parking, food, or Kutchi customs…`
                  : `Ask about ${stopTitle}, parking, local food, timing, or ${tripMeta?.destination || 'route'} tips…`,
                `${stopTitle} નો ઇતિહાસ, પાર્કિંગ, સગવડ કે ખાણીપીણી વિશે પૂછો…`,
                `${stopTitle} का इतिहास, पार्किंग, सुविधा या खाने के बारे में पूछें…`,
              )}
              className="flex-1 min-h-[48px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-4 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
            <button
              type="submit"
              disabled={loading || question.trim().length < 3}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-55 transition-colors cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{tr(lang, 'Asking…', 'પૂછી રહ્યા છીએ…', 'पूछ रहे हैं…')}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{tr(lang, 'Ask Companion', 'ગાઇડને પૂછો', 'गाइड से पूछें')}</span>
                </>
              )}
            </button>
          </form>

          {/* Error Notice */}
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-4 py-3 text-xs sm:text-sm text-[#A23620] dark:text-[#F39B87]"
            >
              {error}
            </div>
          )}

          {/* Structured Heritage & Family Answer Card */}
          {reply && (
            <article className="rounded-2xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {reply.headline}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3E3832] dark:text-[#D5CCC0]">
                    {reply.answer}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                    <button
                      type="button"
                      onClick={handleToggleSpeech}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFD2BA] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] cursor-pointer"
                    >
                      {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>{isSpeaking ? tr(lang, 'Stop', 'બંધ કરો', 'रोकें') : tr(lang, 'Listen', 'સાંભળો', 'सुनें')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveToNote}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2E634D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#234E3C] cursor-pointer"
                  >
                    {savedToNote ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                    <span>
                      {savedToNote
                        ? tr(lang, 'Saved to Note', 'નોંધમાં ઉમેરાયું', 'नोट में सहेजा गया')
                        : tr(lang, 'Save to Day Note', 'નોંધમાં સેવ કરો', 'दिन के नोट में जोड़ें')}
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
                  <p className="font-semibold text-[#C4452B] dark:text-[#F07C62] mb-1">
                    {tr(lang, 'Heritage & Context', 'ઇતિહાસ અને મહત્વ', 'विरासत व कहानी')}
                  </p>
                  <p className="text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                    {reply.heritageStory}
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
                  <p className="font-semibold text-[#2E634D] dark:text-[#6EC29E] mb-1">
                    {tr(lang, 'Family & Elder Comfort', 'પરિવાર અને વડીલ ટિપ્સ', 'परिवार व बुजुर्ग सलाह')}
                  </p>
                  <p className="text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                    {reply.familyTip}
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1">
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>
                      {isKutchTrip
                        ? tr(lang, 'Local Kutchi / Gujarati Phrase', 'સ્થાનિક કચ્છી વાક્ય', 'स्थानीय कच्छी वाक्यांश')
                        : tr(lang, 'Helpful Local Phrase', 'સ્થાનિક ઉપયોગી વાક્ય', 'उपयोगी स्थानीय वाक्यांश')}
                    </span>
                  </p>
                  <p className="text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed font-medium">
                    {reply.kutchiPhrase}
                  </p>
                </div>
              </div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
