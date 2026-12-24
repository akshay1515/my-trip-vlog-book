import { useState, type FormEvent } from 'react';
import { Eye } from 'lucide-react';
import { UI_COPY, t, tr } from '../../data/tripData';
import type { AddCustomStopInput } from '../../hooks/useTripStorage';
import type {
  CustomTripStop,
  DayScheduleOverride,
  Lang,
  StopKind,
  ToddlerRoutineConfig,
  TripDay,
  TripStop,
} from '../../types/trip';
import {
  formatMinutes12h,
  parse24hMinutes,
  type DayRoutineSyncSummary,
} from '../../utils/toddlerRoutineSync';
import { STOP_KIND_OPTIONS } from './itineraryConstants';

interface DayCustomizersPanelProps {
  lang: Lang;
  activeDay: TripDay;
  addingStopPanel: boolean;
  editingDayPanel: boolean;
  editingRoutinePanel: boolean;
  hiddenStopsForActiveDay: TripStop[];
  toddlerRoutine: ToddlerRoutineConfig;
  routineSync: DayRoutineSyncSummary;
  dayDateDraft: string;
  dayTitleDraft: string;
  dayStayDraft: string;
  dayStayStatusDraft: 'confirmed' | 'book' | 'home';
  onChangeDayDateDraft: (val: string) => void;
  onChangeDayTitleDraft: (val: string) => void;
  onChangeDayStayDraft: (val: string) => void;
  onChangeDayStayStatusDraft: (val: 'confirmed' | 'book' | 'home') => void;
  onSaveDayOverride: (e: FormEvent) => void;
  onAddCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop | unknown>;
  onStopAdded: (stopId: string) => void;
  onCloseAddStopPanel: () => void;
  onToggleHideStop: (stopId: string) => void;
  onRestoreAllDayStops?: () => void;
  onUpdateToddlerRoutine: (patch: Partial<ToddlerRoutineConfig>) => void;
  onResetToddlerRoutine: () => void;
}

export function DayCustomizersPanel({
  lang,
  activeDay,
  addingStopPanel,
  editingDayPanel,
  editingRoutinePanel,
  hiddenStopsForActiveDay,
  toddlerRoutine,
  routineSync,
  dayDateDraft,
  dayTitleDraft,
  dayStayDraft,
  dayStayStatusDraft,
  onChangeDayDateDraft,
  onChangeDayTitleDraft,
  onChangeDayStayDraft,
  onChangeDayStayStatusDraft,
  onSaveDayOverride,
  onAddCustomStop,
  onStopAdded,
  onCloseAddStopPanel,
  onToggleHideStop,
  onRestoreAllDayStops,
  onUpdateToddlerRoutine,
  onResetToddlerRoutine,
}: DayCustomizersPanelProps) {
  const [newStopTitle, setNewStopTitle] = useState('');
  const [newStopTime, setNewStopTime] = useState('');
  const [newStopKind, setNewStopKind] = useState<StopKind>('sightseeing');
  const [newStopNote, setNewStopNote] = useState('');
  const [addingStopBusy, setAddingStopBusy] = useState(false);

  const handleCreateStop = async (e: FormEvent) => {
    e.preventDefault();
    if (newStopTitle.trim().length < 2) return;
    setAddingStopBusy(true);
    try {
      const created = (await onAddCustomStop({
        dayNumber: activeDay.dayNumber,
        title: newStopTitle.trim(),
        time: newStopTime.trim() || 'Flexible',
        kind: newStopKind,
        note: newStopNote.trim(),
      })) as CustomTripStop | undefined;
      setNewStopTitle('');
      setNewStopTime('');
      setNewStopNote('');
      onCloseAddStopPanel();
      if (created?.id) {
        onStopAdded(created.id);
      }
    } finally {
      setAddingStopBusy(false);
    }
  };

  return (
    <>
      {addingStopPanel && (
        <form
          onSubmit={handleCreateStop}
          className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-4">
            <label htmlFor="new-stop-title" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Place / Stop Name', 'સ્થળનું નામ', 'स्थान / स्टॉप का नाम')}
            </label>
            <input
              id="new-stop-title"
              type="text"
              required
              maxLength={120}
              value={newStopTitle}
              onChange={(e) => setNewStopTitle(e.target.value)}
              placeholder={tr(lang, 'e.g. Lake Pichola / Old Town Stop', 'દા.ત. મુખ્ય સ્થળ અથવા બ્રેક સ્ટોપ', 'उदा. मुख्य दर्शनीय स्थल / पड़ाव')}
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-stop-time" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Time', 'સમય', 'समय')}
            </label>
            <input
              id="new-stop-time"
              type="text"
              maxLength={32}
              value={newStopTime}
              onChange={(e) => setNewStopTime(e.target.value)}
              placeholder="4:00 PM"
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-stop-kind" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Type', 'પ્રકાર', 'प्रकार')}
            </label>
            <select
              id="new-stop-kind"
              value={newStopKind}
              onChange={(e) => setNewStopKind(e.target.value as StopKind)}
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            >
              {STOP_KIND_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {t(UI_COPY.itinerary.stopTypes[k], lang)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-stop-note" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Quick Note', 'નોંધ', 'संक्षिप्त नोट')}
            </label>
            <input
              id="new-stop-note"
              type="text"
              maxLength={200}
              value={newStopNote}
              onChange={(e) => setNewStopNote(e.target.value)}
              placeholder={tr(lang, 'Optional note', 'વૈકલ્પિક', 'वैकल्पिक')}
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={addingStopBusy}
              className="w-full px-3 py-2 rounded-lg bg-[#2E634D] text-white text-xs font-semibold hover:bg-[#234E3C] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {addingStopBusy ? '...' : tr(lang, 'Save Stop', 'ઉમેરો', 'स्थान सहेजें')}
            </button>
          </div>
        </form>
      )}

      {editingDayPanel && (
        <form
          onSubmit={onSaveDayOverride}
          className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label htmlFor="edit-day-date" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Date Label', 'તારીખ', 'तिथि')}
            </label>
            <input
              id="edit-day-date"
              type="text"
              maxLength={40}
              value={dayDateDraft}
              onChange={(e) => onChangeDayDateDraft(e.target.value)}
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="edit-day-title" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Day Title', 'દિવસ શીર્ષક', 'दिन का शीर्षक')}
            </label>
            <input
              id="edit-day-title"
              type="text"
              maxLength={120}
              value={dayTitleDraft}
              onChange={(e) => onChangeDayTitleDraft(e.target.value)}
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="edit-day-stay" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Overnight Hotel / Stay', 'રાત્રિ રોકાણ / હોટેલ', 'रात्रि विश्राम / होटल')}
            </label>
            <input
              id="edit-day-stay"
              type="text"
              maxLength={120}
              value={dayStayDraft}
              onChange={(e) => onChangeDayStayDraft(e.target.value)}
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="edit-day-status" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
              {tr(lang, 'Booking', 'બુકિંગ', 'बुकिंग')}
            </label>
            <select
              id="edit-day-status"
              value={dayStayStatusDraft}
              onChange={(e) =>
                onChangeDayStayStatusDraft(e.target.value as 'confirmed' | 'book' | 'home')
              }
              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            >
              <option value="confirmed">{t(UI_COPY.itinerary.stayStatusLabels.confirmed, lang)}</option>
              <option value="book">{t(UI_COPY.itinerary.stayStatusLabels.book, lang)}</option>
              <option value="home">{t(UI_COPY.itinerary.stayStatusLabels.home, lang)}</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full px-3 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
            >
              {tr(lang, 'Save Day', 'સાચવો', 'सहेजें')}
            </button>
          </div>
        </form>
      )}

      {hiddenStopsForActiveDay.length > 0 && (
        <div className="pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#847A6D] dark:text-[#9A9083] font-medium">
            {tr(
              lang,
              `Skipped / removed (${hiddenStopsForActiveDay.length}):`,
              `હટાવેલા સ્થળો (${hiddenStopsForActiveDay.length}):`,
              `हटाए गए स्थान (${hiddenStopsForActiveDay.length}):`,
            )}
          </span>
          {hiddenStopsForActiveDay.map((hs) => (
            <button
              key={hs.id}
              type="button"
              onClick={() => onToggleHideStop(hs.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F2ECE1] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#E4DBCB] dark:hover:bg-[#2E2924] transition-colors cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>{t(hs.title, lang)}</span>
            </button>
          ))}
          {onRestoreAllDayStops && hiddenStopsForActiveDay.length > 1 && (
            <button
              type="button"
              onClick={onRestoreAllDayStops}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#1D3557]/30 dark:border-[#88B4EB]/35 text-[#1D3557] dark:text-[#88B4EB] font-semibold hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
            >
              <span>{tr(lang, 'Restore All', 'બધા ફરી લાવો', 'सभी वापस लाएँ')}</span>
            </button>
          )}
        </div>
      )}

      {editingRoutinePanel && (
        <div className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] space-y-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#5E564C] dark:text-[#B5AA9B] pb-2">
            <span>
              <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Milk:', 'દૂધ:', 'दूध:')}</strong>{' '}
              <span className="font-mono-num">{formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))}</span>
            </span>
            <span>
              <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Lunch:', 'ભોજન:', 'लंच:')}</strong>{' '}
              <span className="font-mono-num">{formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))}</span>
            </span>
            <span>
              <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Nap:', 'ઊંઘ:', 'झपकी:')}</strong>{' '}
              <span className="font-mono-num">{routineSync.napWindowLabel}</span>
            </span>
            <span>
              <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Dinner:', 'રાત્રિભોજન:', 'डिनर:')}</strong>{' '}
              <span className="font-mono-num">{formatMinutes12h(parse24hMinutes(toddlerRoutine.dinnerTime))}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label htmlFor="tr-milk" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                {tr(lang, 'Morning Milk', 'સવારનું દૂધ', 'सुबह का दूध')}
              </label>
              <input
                id="tr-milk"
                type="time"
                value={toddlerRoutine.morningMilkTime}
                onChange={(e) => onUpdateToddlerRoutine({ morningMilkTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              />
            </div>
            <div>
              <label htmlFor="tr-lunch" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                {tr(lang, 'Lunch Time', 'બપોરનું ભોજન', 'दोपहर का भोजन')}
              </label>
              <input
                id="tr-lunch"
                type="time"
                value={toddlerRoutine.lunchTime}
                onChange={(e) => onUpdateToddlerRoutine({ lunchTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              />
            </div>
            <div>
              <label htmlFor="tr-nap" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                {tr(lang, 'Nap Start', 'ઊંઘનો સમય', 'झपकी शुरू')}
              </label>
              <input
                id="tr-nap"
                type="time"
                value={toddlerRoutine.napStartTime}
                onChange={(e) => onUpdateToddlerRoutine({ napStartTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              />
            </div>
            <div>
              <label htmlFor="tr-nap-dur" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                {tr(lang, 'Nap Length', 'ઊંઘ કેટલી મિ.', 'झपकी अवधि')}
              </label>
              <select
                id="tr-nap-dur"
                value={toddlerRoutine.napDurationMin}
                onChange={(e) =>
                  onUpdateToddlerRoutine({ napDurationMin: Number.parseInt(e.target.value, 10) || 90 })
                }
                className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              >
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
                <option value={120}>120 min</option>
              </select>
            </div>
            <div>
              <label htmlFor="tr-snack" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                {tr(lang, 'Evening Snack', 'સાંજનો નાસ્તો', 'शाम का स्नैक')}
              </label>
              <input
                id="tr-snack"
                type="time"
                value={toddlerRoutine.eveningSnackTime}
                onChange={(e) => onUpdateToddlerRoutine({ eveningSnackTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              />
            </div>
            <div>
              <label htmlFor="tr-dinner" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                {tr(lang, 'Dinner Time', 'રાત્રિભોજન', 'रात का खाना')}
              </label>
              <input
                id="tr-dinner"
                type="time"
                value={toddlerRoutine.dinnerTime}
                onChange={(e) => onUpdateToddlerRoutine({ dinnerTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
            <span>{t(routineSync.idealDepartureDetail, lang)}</span>
            <button
              type="button"
              onClick={onResetToddlerRoutine}
              className="text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
            >
              {tr(lang, 'Reset Default Routine', 'ડિફૉલ્ટ સમય પર લાવો', 'डिफ़ॉल्ट रूटीन पर लौटें')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
