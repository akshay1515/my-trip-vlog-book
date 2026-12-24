import { FormEvent, useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { INITIAL_CHECKLIST, UI_COPY, t, tr } from '../data/tripData';
import type { ChecklistCategory, ChecklistItem, Lang, LocalizedText } from '../types/trip';

interface PreflightItem {
  id: string;
  label: LocalizedText;
  hint: LocalizedText;
}

const TONIGHT_PREFLIGHT_ITEMS: PreflightItem[] = [
  {
    id: 'preflight-cng',
    label: {
      en: 'CNG tank full + half tank Petrol tonight',
      gu: 'આજે રાત્રે CNG ટાંકી ફુલ + અડધી ટાંકી પેટ્રોલ',
      hi: 'आज रात CNG टैंक फुल + आधा टैंक पेट्रोल भरवाएँ',
    },
    hint: {
      en: 'Ready for crisp 6:30 AM Ahmedabad roll-out',
      gu: 'સવારે ૬:૩૦ વાગ્યે સીધા નીકળવા માટે તૈયાર',
      hi: 'सुबह 6:30 बजे बिना रुके निकलने के लिए तैयार',
    },
  },
  {
    id: 'preflight-permit',
    label: {
      en: 'Bhirandiyara White Rann Permit + 5 Original IDs',
      gu: 'ભીરંડિયારા સફેદ રણ પરમિટ + ૫ ઓરિજિનલ આઈડી',
      hi: 'भिरंडियारा सफ़ेद रण परमिट + 5 मूल आईडी कार्ड',
    },
    hint: {
      en: 'Printout + offline phone PDF ready in glovebox',
      gu: 'પ્રિન્ટ અને ફોન PDF ગ્લોવબોક્સમાં રાખો',
      hi: 'प्रिंटआउट व ऑफ़लाइन फ़ोन PDF ग्लोवबॉक्स में रखें',
    },
  },
  {
    id: 'preflight-toddler',
    label: {
      en: 'Toddler front-seat pouch (milk flask, sipper, meds, wipes)',
      gu: 'નાનકીની આગળની બેગ (ગરમ દૂધ થર્મોસ, સિપર, દવા, વાઇપ્સ)',
      hi: 'नन्ही के लिए केबिन बैग (गर्म दूध थर्मस, सिपर, दवाइयाँ, वाइप्स)',
    },
    hint: {
      en: 'Keep inside cabin, never locked in rear boot',
      gu: 'ડેકીમાં નહીં, હંમેશા સીટ પાસે કેબિનમાં રાખો',
      hi: 'पीछे बूट में नहीं, हमेशा केबिन में पास रखें',
    },
  },
  {
    id: 'preflight-elders',
    label: {
      en: 'Elders morning BP/Sugar meds + shawls & woollen caps',
      gu: 'વડીલોની સવારની BP/શુગર દવા + શાલ અને ગરમ ટોપી',
      hi: 'बड़ों की सुबह की BP/शुगर दवाइयाँ + शॉल व ऊनी टोपी',
    },
    hint: {
      en: 'Mandvi sea breeze & Rann night drops to ~11°C',
      gu: 'માંડવી દરિયાકાંઠે અને રણમાં રાત્રે ~૧૧°C ઠંડી',
      hi: 'मांडवी हवा और रण की रात में ~11°C तक ठंड',
    },
  },
  {
    id: 'preflight-fastag',
    label: {
      en: 'FASTag ₹1,500+ balance + ₹2,000 small cash notes',
      gu: 'FASTag ₹૧,૫૦૦+ બેલેન્સ + ₹૨,૦૦૦ છૂટા રોકડ રૂપિયા',
      hi: 'FASTag ₹1,500+ बैलेंस + ₹2,000 छोटे नकद नोट',
    },
    hint: {
      en: 'UPI signal fluctuates near Dholavira & rural dhabas',
      gu: 'ધોળાવીરા અને ગ્રામ્ય ધાબા પર UPI નેટવર્ક નબળું હોય છે',
      hi: 'धोलावीरा व ग्रामीण ढाबों पर UPI नेटवर्क कमज़ोर रहता है',
    },
  },
  {
    id: 'preflight-offline',
    label: {
      en: 'Offline OSM Kutch map saved + phones/powerbank 100%',
      gu: 'ઓફલાઇન OSM કચ્છ મેપ સેવ + ફોન અને પાવરબેંક ૧૦૦% ચાર્જ',
      hi: 'ऑफ़लाइन OSM कच्छ मैप सेव + फ़ोन और पावरबैंक 100% चार्ज',
    },
    hint: {
      en: 'Also confirm Cloud Sync sign-in on family phones',
      gu: 'પરિવારના બધા ફોનમાં ક્લાઉડ સિંક લોગિન ચકાસો',
      hi: 'परिवार के सभी फ़ोन में क्लाउड सिंक लॉगिन जाँच लें',
    },
  },
  {
    id: 'preflight-car',
    label: {
      en: 'Tyre air (incl. stepney), wiper water, torch & car papers',
      gu: 'ટાયર હવા (સ્ટેપની સાથે), વાઇપર પાણી, ટોર્ચ અને RC/વીમો',
      hi: 'टायर हवा (स्टेपनी सहित), वाइपर पानी, टॉर्च व कार के कागज़',
    },
    hint: {
      en: 'Quick 3-minute walkaround before locking boot tonight',
      gu: 'આજે રાત્રે ડેકી લોક કરતાં પહેલાં ૩ મિનિટમાં ચકાસો',
      hi: 'आज रात डिक्की लॉक करने से पहले 3 मिनट में जाँच लें',
    },
  },
  {
    id: 'preflight-snacks',
    label: {
      en: 'Morning masala chai thermos & dry khakhra/thepla box',
      gu: 'સવારની મસાલા ચા થર્મોસ + ખાખરા/થેપલાનો ડબ્બો તૈયાર',
      hi: 'सुबह की मसाला चाय थर्मस + खाखरा/थेपला का डिब्बा तैयार',
    },
    hint: {
      en: 'Great backup for Viramgam–Halvad dawn stretch',
      gu: 'વિરમગામ–હળવદ સવારના રસ્તામાં ઉપયોગી નાસ્તો',
      hi: 'विरमगाम–हलवद सुबह के रास्ते में बढ़िया सहारा',
    },
  },
];

interface PackingChecklistSectionProps {
  lang: Lang;
  checkedIds: Record<string, boolean>;
  customItems: ChecklistItem[];
  onToggleChecked: (itemId: string) => void;
  onAddCustomItem: (item: ChecklistItem) => void;
  onRemoveCustomItem: (itemId: string) => void;
  onClearAllChecked: () => void;
  preflightChecks: Record<string, boolean>;
  onTogglePreflightCheck: (checkId: string) => void;
  onResetPreflightChecks: () => void;
}

const CATEGORIES: ChecklistCategory[] = ['toddler', 'car_cng', 'elders', 'clothes_temple'];

export function PackingChecklistSection({
  lang,
  checkedIds,
  customItems,
  onToggleChecked,
  onAddCustomItem,
  onRemoveCustomItem,
  onClearAllChecked,
  preflightChecks,
  onTogglePreflightCheck,
  onResetPreflightChecks,
}: PackingChecklistSectionProps) {
  const [activeCat, setActiveCat] = useState<ChecklistCategory>('toddler');
  const [newItemText, setNewItemText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const preflightDoneCount = useMemo(
    () => TONIGHT_PREFLIGHT_ITEMS.filter((item) => Boolean(preflightChecks[item.id])).length,
    [preflightChecks],
  );
  const preflightPct = Math.round((preflightDoneCount / TONIGHT_PREFLIGHT_ITEMS.length) * 100);

  const allItems = useMemo(() => [...customItems, ...INITIAL_CHECKLIST], [customItems]);
  const visibleItems = useMemo(
    () => allItems.filter((item) => item.category === activeCat),
    [allItems, activeCat],
  );

  const totalCount = allItems.length;
  const packedCount = useMemo(
    () => allItems.filter((item) => checkedIds[item.id]).length,
    [allItems, checkedIds],
  );
  const progressPct = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAddCustomItem({
      id: `custom-${Date.now()}`,
      category: activeCat,
      label: { en: trimmed, gu: trimmed, hi: trimmed },
      isCustom: true,
    });
    setNewItemText('');
  };

  return (
    <section id="checklist" className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#F5F0E6]/60 dark:bg-[#161412]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Tonight's Departure Readiness Preflight Card */}
        <div className="mb-10 rounded-2xl bg-white dark:bg-[#1B1815] border border-[#DFD2BA] dark:border-[#352F28] p-5 sm:p-6 shadow-[0_6px_22px_rgba(29,26,23,0.04)] dark:shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFE8DA] dark:border-[#302A24]">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4452B] dark:text-[#F07C62]">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {tr(
                    lang,
                    'Tonight’s Departure Preflight · 19 Dec 6:30 AM Roll-Out',
                    'આજ રાતની અંતિમ તૈયારી · ૧૯ ડિસે. સવારે ૬:૩૦ પ્રસ્થાન',
                    'आज रात की अंतिम तैयारी · 19 दिस. सुबह 6:30 प्रस्थान',
                  )}
                </span>
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {tr(
                  lang,
                  '8 Final Checks Before Sleeping Tonight',
                  'સૂતા પહેલાં તપાસવાના ૮ ખાસ મુદ્દા',
                  'सोने से पहले जाँचने के 8 ज़रूरी बिंदु',
                )}
              </h2>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="font-mono-num text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                  {preflightDoneCount} / {TONIGHT_PREFLIGHT_ITEMS.length} ({preflightPct}%)
                </div>
                <div className="mt-1 w-32 h-1.5 rounded-full bg-[#E4DBCB] dark:bg-[#302A24] overflow-hidden">
                  <div
                    className="h-full bg-[#2E634D] dark:bg-[#6EC29E] transition-all duration-300"
                    style={{ width: `${preflightPct}%` }}
                  />
                </div>
              </div>
              {preflightDoneCount > 0 && (
                <button
                  type="button"
                  onClick={onResetPreflightChecks}
                  aria-label={tr(lang, 'Reset tonight preflight checks', 'આજ રાતના ચેક રીસેટ કરો', 'आज रात के चेक रीसेट करें')}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#E4DBCB] dark:border-[#302A24] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#C4452B] dark:hover:text-[#F07C62] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {TONIGHT_PREFLIGHT_ITEMS.map((item) => {
              const done = Boolean(preflightChecks[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTogglePreflightCheck(item.id)}
                  aria-pressed={done}
                  className={`min-h-[52px] flex items-start gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    done
                      ? 'bg-[#EEF5F1]/75 dark:bg-[#162921]/70 border-[#CBE0D4] dark:border-[#29493B]'
                      : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] hover:border-[#1D3557]/45 dark:hover:border-[#88B4EB]/45'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? 'bg-[#2E634D] border-[#2E634D] text-white'
                        : 'bg-white dark:bg-[#1B1815] border-[#C8BEAC] dark:border-[#4A4137]'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-xs sm:text-sm font-medium leading-snug ${
                        done
                          ? 'line-through text-[#665E54] dark:text-[#8E8477]'
                          : 'text-[#1D1A17] dark:text-[#F4EFE6]'
                      }`}
                    >
                      {t(item.label, lang)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#665E54] dark:text-[#A89E90]">
                      {t(item.hint, lang)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '09. Packing Readiness', '૦૯. પેકિંગ તૈયારી', '09. पैकिंग तैयारी')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.checklist.heading, lang)}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {t(UI_COPY.checklist.subheading, lang)}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="font-mono-num text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
              {packedCount} / {totalCount} {t(UI_COPY.checklist.packedLabel, lang)} ({progressPct}%)
            </div>
            <div className="w-52 h-2 rounded-full bg-[#E4DBCB] dark:bg-[#302A24] overflow-hidden">
              <div
                className="h-full bg-[#2E634D] dark:bg-[#6EC29E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl border border-[#E4DBCB] dark:border-[#302A24] overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const catItems = allItems.filter((i) => i.category === cat);
              const catPacked = catItems.filter((i) => checkedIds[i.id]).length;
              const isSelected = activeCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                      : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  {t(UI_COPY.checklist.categories[cat], lang)}{' '}
                  <span className="font-mono-num text-[11px] text-[#847A6D] dark:text-[#9A9083] ml-1">
                    {catPacked}/{catItems.length}
                  </span>
                </button>
              );
            })}
          </div>

          {packedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  window.setTimeout(() => setConfirmClear(false), 3500);
                  return;
                }
                onClearAllChecked();
                setConfirmClear(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {confirmClear
                  ? tr(lang, 'Click again to clear', 'ફરી ક્લિક કરી ખાતરી કરો', 'हटाने के लिए फिर क्लिक करें')
                  : t(UI_COPY.checklist.resetBtn, lang)}
              </span>
            </button>
          )}
        </div>

        {/* Checklist Card */}
        <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6">
          {/* Add Custom Item Form */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pb-5 mb-5 border-b border-[#EFE8DA] dark:border-[#302A24]">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder={t(UI_COPY.checklist.addPlaceholder, lang)}
              className="flex-1 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-4 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
            <button
              type="submit"
              disabled={!newItemText.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t(UI_COPY.checklist.addBtn, lang)}</span>
            </button>
          </form>

          {/* Items List */}
          <ul className="divide-y divide-[#EFE8DA] dark:divide-[#302A24]">
            {visibleItems.map((item) => {
              const isChecked = !!checkedIds[item.id];
              return (
                <li
                  key={item.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChecked(item.id)}
                    className="flex items-start gap-3.5 text-left flex-1 cursor-pointer group"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#2E634D] border-[#2E634D] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#C8BEAC] dark:border-[#4A4137] group-hover:border-[#1D3557] dark:group-hover:border-[#88B4EB]'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <span
                      className={`text-sm sm:text-[15px] leading-relaxed transition-colors ${
                        isChecked ? 'line-through text-[#847A6D] dark:text-[#786F64]' : 'text-[#1D1A17] dark:text-[#F4EFE6]'
                      }`}
                    >
                      {t(item.label, lang)}
                    </span>
                  </button>

                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomItem(item.id)}
                      aria-label={tr(lang, 'Remove item', 'વસ્તુ દૂર કરો', 'आइटम हटाएँ')}
                      className="p-1.5 rounded-md text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:bg-[#FBECE8] dark:hover:bg-[#2E1814] transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
