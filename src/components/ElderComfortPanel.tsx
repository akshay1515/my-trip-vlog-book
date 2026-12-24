import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Coffee,
  Droplets,
  Gauge,
  HeartHandshake,
  MapPin,
  Navigation,
  Send,
  Smile,
  X,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { InAppNavTarget } from '../types/navigation';
import type {
  DriverId,
  ElderComfortNudge,
  ElderComfortState,
  ElderNudgeKind,
  Lang,
  TripStop,
} from '../types/trip';
import {
  formatNudgeClock,
  getElderNudgeTitle,
  getElderSenderLabel,
} from '../utils/elderComfortHelpers';

interface ElderComfortPanelProps {
  lang: Lang;
  elderComfort: ElderComfortState;
  activeDriver: DriverId;
  activeDayNumber: number;
  nextStop: TripStop | null;
  onSendNudge: (
    kind: ElderNudgeKind,
    options?: {
      senderRole?: ElderComfortNudge['senderRole'];
      senderLabel?: string;
      note?: string;
      dayNumber?: number;
      stopId?: string;
      stopTitle?: string;
    },
  ) => void;
  onRespondNudge: (
    action: 'acknowledge' | 'resolve',
    options?: {
      driverReply?: string;
      etaMinutes?: number;
      responderLabel?: string;
    },
  ) => void;
  onClearNudge: () => void;
  onLogTeaBreakReset: (note?: string) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
}

export function ElderComfortPanel({
  lang,
  elderComfort,
  activeDriver,
  activeDayNumber,
  nextStop,
  onSendNudge,
  onRespondNudge,
  onClearNudge,
  onLogTeaBreakReset,
  onNavigateInApp,
}: ElderComfortPanelProps) {
  const [replyDraft, setReplyDraft] = useState('');
  const [customNoteDraft, setCustomNoteDraft] = useState('');

  const curNudge = elderComfort.currentNudge;
  const driverLabel =
    activeDriver === 'me'
      ? tr(lang, 'Son-in-law', 'જમાઈ', 'दामाद')
      : tr(lang, 'Papa (FIL)', 'પપ્પા', 'पापाजी');

  const handleQuickReply = (etaMinutes: number, replyText: string) => {
    onRespondNudge('acknowledge', {
      etaMinutes,
      driverReply: replyText,
      responderLabel: driverLabel,
    });
  };

  const handleCustomReplySubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = replyDraft.trim();
    if (!cleaned) return;
    onRespondNudge('acknowledge', {
      driverReply: cleaned,
      responderLabel: driverLabel,
    });
    setReplyDraft('');
  };

  const handleCabinQuickNudge = (kind: ElderNudgeKind) => {
    onSendNudge(kind, {
      senderRole: 'elders',
      note: customNoteDraft.trim() || undefined,
      dayNumber: activeDayNumber,
      stopId: nextStop?.id,
      stopTitle: nextStop ? t(nextStop.title, lang) : undefined,
    });
    setCustomNoteDraft('');
  };

  const renderNudgeIcon = (kind: ElderNudgeKind) => {
    switch (kind) {
      case 'tea_rest':
        return <Coffee className="w-4 h-4 shrink-0" />;
      case 'washroom':
        return <MapPin className="w-4 h-4 shrink-0" />;
      case 'water_stretch':
        return <Droplets className="w-4 h-4 shrink-0" />;
      case 'slow_down':
        return <Gauge className="w-4 h-4 shrink-0" />;
      case 'all_good':
        return <Smile className="w-4 h-4 shrink-0" />;
    }
  };

  return (
    <div id="elder-comfort" className="py-2 sm:py-3">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        {/* Top Live Status & Driver Two-Way Controls */}
        <div className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#FDF5E7] dark:bg-[#2B2112] text-[#9A5810] dark:text-[#F4B972]">
                <HeartHandshake className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(
                    lang,
                    'Two-Way Elders Comfort & Chai Line',
                    'વડીલો માટે આરામ અને ચા લાઇવ સંદેશ',
                    'बड़ों के लिए आराम व चाय लाइव संदेश',
                  )}
                </h3>
                <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Instant requests from Elders View sync live here; replies appear right on their screen.',
                    'વડીલો વ્યૂમાંથી મોકલેલી વિનંતી અહીં તરત દેખાય છે અને તમારો જવાબ તેમના ફોનમાં દેખાય છે.',
                    'बड़े व्यू से भेजी गई विनती यहाँ तुरंत दिखती है और आपका जवाब उनकी स्क्रीन पर दिखता है।',
                  )}
                </p>
              </div>
            </div>

            {curNudge && (
              <button
                type="button"
                onClick={onClearNudge}
                className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-[#DFD2BA] dark:border-[#3A332B] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] cursor-pointer self-start sm:self-center"
              >
                <X className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Dismiss Current', 'હાલનું બંધ કરો', 'अभी हटाएँ')}</span>
              </button>
            )}
          </div>

          {/* Current Request / Feedback State */}
          {curNudge ? (
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${
                curNudge.status === 'active'
                  ? curNudge.kind === 'washroom'
                    ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24]'
                    : 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#5E451F]'
                  : curNudge.status === 'acknowledged'
                    ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#9EC5B2] dark:border-[#2F5A46]'
                    : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ${
                        curNudge.status === 'active'
                          ? 'bg-[#C4452B] text-white'
                          : curNudge.status === 'acknowledged'
                            ? 'bg-[#2E634D] text-white'
                            : 'bg-[#E4DBCB] dark:bg-[#352F28] text-[#3F3A34] dark:text-[#D5CCC0]'
                      }`}
                    >
                      {renderNudgeIcon(curNudge.kind)}
                      <span>
                        {curNudge.status === 'active'
                          ? tr(lang, 'Requested Now', 'તાજી વિનંતી', 'नई विनती')
                          : curNudge.status === 'acknowledged'
                            ? tr(lang, 'Confirmed by Driver', 'ડ્રાઇવરે મંજૂર કર્યું', 'ड्राइवर ने पुष्टि की')
                            : tr(lang, 'Resolved ✓', 'પૂર્ણ થયું ✓', 'पूर्ण हुआ ✓')}
                      </span>
                    </span>
                    <span className="text-[#1D3557] dark:text-[#88B4EB]">
                      {getElderSenderLabel(curNudge.senderRole, curNudge.senderLabel, lang)}
                    </span>
                    <span className="font-mono-num text-[#665E54] dark:text-[#A89E90]">
                      · {formatNudgeClock(curNudge.createdAt)}
                    </span>
                  </div>

                  <p className="font-display text-lg sm:text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {getElderNudgeTitle(curNudge.kind, lang)}
                  </p>
                  {curNudge.note && (
                    <p className="text-sm text-[#3F3A34] dark:text-[#D5CCC0]">“{curNudge.note}”</p>
                  )}
                  {curNudge.driverReply && (
                    <p className="text-xs sm:text-sm font-medium text-[#204938] dark:text-[#8CD4B5]">
                      {tr(lang, 'Sent to Elders View:', 'વડીલોના ફોનમાં મોકલ્યું:', 'बड़ों की स्क्रीन पर भेजा:')}{' '}
                      {curNudge.driverReply}
                      {typeof curNudge.etaMinutes === 'number' ? ` (~${curNudge.etaMinutes} min)` : ''}
                    </p>
                  )}
                </div>

                {curNudge.status !== 'resolved' && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onRespondNudge('resolve', {
                          driverReply: tr(
                            lang,
                            'Stopped for break — stretch & relax!',
                            'બ્રેક માટે રોકાયા — આરામ કરો!',
                            'ब्रेक के लिए रुक गए हैं — आराम करें!',
                          ),
                          responderLabel: driverLabel,
                        });
                        onLogTeaBreakReset(`Elders ${getElderNudgeTitle(curNudge.kind, 'en')} halt`);
                      }}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E634D] text-white text-xs font-semibold hover:bg-[#234E3C] transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Mark Stopped & Log Break ✓', 'રોકાયા ✓ (બ્રેક નોંધો)', 'रुक गए ✓ (ब्रेक दर्ज)')}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* One-Tap Driver Reply Chips when Active or Acknowledged */}
              {curNudge.status !== 'resolved' && (
                <div className="space-y-2.5 pt-2 border-t border-black/10 dark:border-white/10">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickReply(
                          2,
                          tr(
                            lang,
                            'Pulling over safely in ~2 min',
                            '~૨ મિનિટમાં સુરક્ષિત જગ્યાએ રોકી રહ્યા છીએ',
                            '~2 मिनट में सुरक्षित जगह रोक रहे हैं',
                          ),
                        )
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1B1815] border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F2ECE1] dark:hover:bg-[#2A241E] cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Stopping Now (~2m)', 'હમણાં રોકીએ છીએ (~૨ મિ.)', 'अभी रोक रहे हैं (~2 मि.)')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleQuickReply(
                          10,
                          tr(
                            lang,
                            'Stopping at next clean stall in ~10 min',
                            'આગળના સારા સ્ટોલ પર ~૧૦ મિનિટમાં રોકીશું',
                            'अगले साफ स्टॉल पर ~10 मिनट में रुकेंगे',
                          ),
                        )
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1B1815] border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F2ECE1] dark:hover:bg-[#2A241E] cursor-pointer"
                    >
                      <Coffee className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Tea Halt in ~10m', 'ચા માટે ~૧૦ મિનિટમાં', 'चाय ब्रेक ~10 मिनट में')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleQuickReply(
                          20,
                          tr(
                            lang,
                            'Halting at upcoming clean facility in ~20 min',
                            'આગળની સારી સુવિધાએ ~૨૦ મિનિટમાં રોકીશું',
                            'आगे की साफ सुविधा पर ~20 मिनट में रुकेंगे',
                          ),
                        )
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1B1815] border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F2ECE1] dark:hover:bg-[#2A241E] cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Halt in ~20m', '~૨૦ મિનિટમાં રોકાણ', '~20 मिनट में रुकेंगे')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onNavigateInApp({
                          mode: 'point',
                          dayNumber: activeDayNumber,
                          destinationQuery:
                            curNudge.kind === 'washroom'
                              ? 'Highway Restroom Fuel Station, Kutch, Gujarat'
                              : 'Tea & Refreshment Highway Stop, Kutch, Gujarat',
                          destinationLabel:
                            curNudge.kind === 'washroom'
                              ? tr(lang, 'Nearest Washroom & Fuel Halt', 'નજીકનો વોશરૂમ અને બ્રેક', 'निकटतम वॉशरूम व ब्रेक')
                              : tr(lang, 'Nearest Chai & Rest Stall', 'નજીકનો ચા અને આરામ સ્ટોપ', 'निकटतम चाय व आराम स्टॉल'),
                          preferGpsOrigin: true,
                          nonce: Date.now(),
                        })
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] text-white text-xs font-semibold hover:bg-[#162944] cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Find Nearest Halt', 'નજીકનું સ્થળ શોધો', 'पास का स्टॉप खोजें')}</span>
                    </button>
                  </div>

                  <form onSubmit={handleCustomReplySubmit} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      maxLength={160}
                      placeholder={tr(
                        lang,
                        'Type custom message back to Elders View...',
                        'વડીલોના ફોન પર જવાબ લખો...',
                        'बड़ों के फ़ोन पर कस्टम जवाब लिखें...',
                      )}
                      className="flex-1 min-h-[40px] rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-1.5 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] focus:outline-none focus:border-[#1D3557]"
                    />
                    <button
                      type="submit"
                      disabled={!replyDraft.trim()}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-white text-xs font-semibold hover:bg-[#162944] disabled:opacity-45 cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Send Reply', 'જવાબ મોકલો', 'जवाब भेजें')}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#CBE0D4] dark:border-[#29493B] bg-[#EEF5F1] dark:bg-[#162921] px-4 py-3 text-sm text-[#204938] dark:text-[#8CD4B5] flex items-center gap-2.5">
              <Smile className="w-4 h-4 shrink-0" />
              <span>
                {tr(
                  lang,
                  'No active comfort requests right now. Elders can tap one button on Elders View anytime.',
                  'હાલ કોઈ બ્રેક વિનંતી નથી. વડીલો તેમના ફોનમાંથી એક ટેપથી વિનંતી મોકલી શકે છે.',
                  'अभी कोई आराम अनुरोध नहीं है। बड़े लोग अपने व्यू से एक टैप में अनुरोध भेज सकते हैं।',
                )}
              </span>
            </div>
          )}

          {/* Passenger-Seat Trigger (for co-pilot logging on Elders' behalf) */}
          <div className="pt-2 border-t border-[#EFE8DA] dark:border-[#302A24] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B]">
                {tr(
                  lang,
                  'Quick Cabin Nudge (log on elders’ behalf from front seat):',
                  'આગળની સીટ પરથી વડીલો વતી ઝડપી બ્રેક નોંધો:',
                  'आगे की सीट से बड़ों की ओर से त्वरित ब्रेक दर्ज करें:',
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCabinQuickNudge('tea_rest')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5C996] dark:border-[#5E451F] bg-[#FDF5E7] dark:bg-[#2B2112] text-[#7D470C] dark:text-[#F4C983] text-xs font-semibold hover:bg-[#F9EBD0] cursor-pointer"
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Tea / Rest', 'ચા / આરામ', 'चाय / आराम')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCabinQuickNudge('washroom')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8B7A9] dark:border-[#532B24] bg-[#FDF3EF] dark:bg-[#2E1814] text-[#8F2F1B] dark:text-[#F39B87] text-xs font-semibold hover:bg-[#F9E3DC] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Washroom Soon', 'વોશરૂમ', 'वॉशरूम')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCabinQuickNudge('water_stretch')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BFD2E6] dark:border-[#2C4563] bg-[#F1F6FB] dark:bg-[#162333] text-[#1D3557] dark:text-[#9BC0EE] text-xs font-semibold hover:bg-[#E4EEF8] cursor-pointer"
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Water & Stretch', 'પાણી / સ્ટ્રેચ', 'पानी / स्ट्रेच')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCabinQuickNudge('all_good')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#9EC5B2] dark:border-[#2F5A46] bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] text-xs font-semibold hover:bg-[#E0EFE7] cursor-pointer"
              >
                <Smile className="w-3.5 h-3.5" />
                <span>{tr(lang, 'All Good ✓', 'બધું બરાબર ✓', 'सब ठीक ✓')}</span>
              </button>
            </div>
          </div>

          {/* Recent Synced Nudge History */}
          {elderComfort.recentNudges.length > 0 && (
            <div className="pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#847A6D] dark:text-[#9A9083]">
                {tr(lang, 'Recent Comfort Log', 'તાજા આરામ સંદેશાઓ', 'हाल के आराम संदेश')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {elderComfort.recentNudges.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#EAE1D0] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs flex items-start justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                        {getElderNudgeTitle(item.kind, lang)}
                      </p>
                      <p className="text-[#5E564C] dark:text-[#B5AA9B] truncate">
                        {getElderSenderLabel(item.senderRole, item.senderLabel, lang)}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                      {item.driverReply && (
                        <p className="text-[#2E634D] dark:text-[#6EC29E] truncate">
                          ↳ {item.driverReply}
                        </p>
                      )}
                    </div>
                    <span className="font-mono-num text-[11px] text-[#847A6D] dark:text-[#9A9083] shrink-0">
                      {formatNudgeClock(item.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
