import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Edit3,
  Loader2,
  MapPin,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { t, tr } from '../../data/tripData';
import type { AddCustomStopInput } from '../../hooks/useTripStorage';
import { companionGateway } from '../../infrastructure/api/companionGateway';
import type {
  CrossedStopRecord,
  CustomTripStop,
  GalleryMediaItem,
  Lang,
  TripDay,
  TripStop,
} from '../../types/trip';
import { encodePhotoSourceToJpegBase64 } from '../../utils/imageEncoding';
import { ADD_NEW_PLACE_VALUE } from './GalleryUploadComposer';

interface GalleryLightboxModalProps {
  lang: Lang;
  tripDays: TripDay[];
  filteredItems: GalleryMediaItem[];
  activeLightboxIdx: number;
  activeLightboxItem: GalleryMediaItem | null;
  stopLookup: Record<string, { stop: TripStop; day: TripDay }>;
  crossedStops: Record<string, CrossedStopRecord>;
  onChangeLightboxItemId: (id: string | null) => void;
  onToggleStopCrossed: (stopId: string) => void;
  onJumpToStop: (dayNumber: number, stopId: string) => void;
  onAddCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop>;
  onUpdateMedia: (
    id: string,
    updates: { caption?: string; dayNumber?: number; stopId?: string },
  ) => Promise<GalleryMediaItem>;
  onDeleteMedia: (id: string) => Promise<void>;
}

export function GalleryLightboxModal({
  lang,
  tripDays,
  filteredItems,
  activeLightboxIdx,
  activeLightboxItem,
  stopLookup,
  crossedStops,
  onChangeLightboxItemId,
  onToggleStopCrossed,
  onJumpToStop,
  onAddCustomStop,
  onUpdateMedia,
  onDeleteMedia,
}: GalleryLightboxModalProps) {
  const [editingInLightbox, setEditingInLightbox] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editDay, setEditDay] = useState(1);
  const [editStopId, setEditStopId] = useState('');
  const [editNewPlaceName, setEditNewPlaceName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [captionGenerating, setCaptionGenerating] = useState(false);
  const [captionError, setCaptionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeLightboxItem) {
      setEditingInLightbox(false);
      setConfirmDeleteId(null);
      setCaptionError(null);
      return;
    }
    setEditCaption(activeLightboxItem.caption);
    setEditDay(activeLightboxItem.dayNumber);
    setEditStopId(activeLightboxItem.stopId);
    setEditNewPlaceName('');
    setEditingInLightbox(false);
    setConfirmDeleteId(null);
    setCaptionError(null);
  }, [activeLightboxItem]);

  useEffect(() => {
    if (!activeLightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onChangeLightboxItemId(null);
      } else if (e.key === 'ArrowRight' && filteredItems.length > 1 && !editingInLightbox) {
        const nextIdx = (activeLightboxIdx + 1) % filteredItems.length;
        onChangeLightboxItemId(filteredItems[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredItems.length > 1 && !editingInLightbox) {
        const prevIdx = (activeLightboxIdx - 1 + filteredItems.length) % filteredItems.length;
        onChangeLightboxItemId(filteredItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightboxItem, activeLightboxIdx, filteredItems, editingInLightbox, onChangeLightboxItemId]);

  const handleSaveLightboxEdit = async () => {
    if (!activeLightboxItem) return;
    setSavingEdit(true);
    try {
      let targetStopId = editStopId;
      if (editStopId === ADD_NEW_PLACE_VALUE) {
        const trimmed = editNewPlaceName.trim();
        if (trimmed.length < 2) {
          setSavingEdit(false);
          return;
        }
        const created = await onAddCustomStop({
          dayNumber: editDay,
          title: trimmed,
          time: 'Flexible',
          kind: 'sightseeing',
          markCrossed: true,
        });
        targetStopId = created.id;
      }
      await onUpdateMedia(activeLightboxItem.id, {
        caption: editCaption.trim(),
        dayNumber: editDay,
        stopId: targetStopId,
      });
      setEditingInLightbox(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteActiveItem = async () => {
    if (!activeLightboxItem) return;
    const idToDelete = activeLightboxItem.id;
    await onDeleteMedia(idToDelete);
    onChangeLightboxItemId(null);
  };

  const handleGenerateAiCaption = async (saveImmediately: boolean) => {
    if (!activeLightboxItem || activeLightboxItem.mediaType !== 'photo' || captionGenerating) return;
    setCaptionError(null);
    setCaptionGenerating(true);
    try {
      const { imageBase64, mimeType } = await encodePhotoSourceToJpegBase64(activeLightboxItem.url);
      const found = stopLookup[activeLightboxItem.stopId];
      const dayTitle = found
        ? t(found.day.title, lang)
        : `Day ${activeLightboxItem.dayNumber}`;
      const stopTitle = found ? t(found.stop.title, lang) : activeLightboxItem.stopId;
      const res = await companionGateway.captionPhoto({
        imageBase64,
        mimeType,
        lang,
        dayNumber: activeLightboxItem.dayNumber,
        dayTitle,
        stopTitle,
        existingNote: (editingInLightbox ? editCaption : activeLightboxItem.caption).trim() || undefined,
      });
      setEditCaption(res.caption);
      if (saveImmediately) {
        await onUpdateMedia(activeLightboxItem.id, { caption: res.caption });
      }
    } catch (err) {
      setCaptionError(
        err instanceof Error
          ? err.message
          : tr(lang, 'Could not generate AI caption.', 'AI કેપ્શન બની શક્યું નહીં.', 'AI कैप्शन नहीं बन सका।'),
      );
    } finally {
      setCaptionGenerating(false);
    }
  };

  const editDayObj = tripDays.find((d) => d.dayNumber === editDay) ?? tripDays[0];

  return (
    <AnimatePresence>
      {activeLightboxItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onChangeLightboxItemId(null)}
          className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full bg-[#1D1A17] rounded-2xl overflow-hidden border border-white/15 my-auto"
          >
            {/* Top Controls */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
              <a
                href={activeLightboxItem.url}
                download={`kutch-yatra-${activeLightboxItem.filename}`}
                aria-label={tr(lang, 'Download media', 'મીડિયા ડાઉનલોડ કરો', 'मीडिया डाउनलोड करें')}
                className="p-2 rounded-lg bg-black/60 text-white hover:bg-black/85 transition-colors"
              >
                <Download className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onChangeLightboxItemId(null)}
                aria-label={tr(lang, 'Close media viewer', 'મીડિયા વ્યૂઅર બંધ કરો', 'मीडिया व्यूअर बंद करें')}
                className="p-2 rounded-lg bg-black/60 text-white hover:bg-black/85 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Media Stage */}
            <div className="relative bg-black flex items-center justify-center min-h-[260px] max-h-[68vh]">
              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx =
                        (activeLightboxIdx - 1 + filteredItems.length) % filteredItems.length;
                      onChangeLightboxItemId(filteredItems[prevIdx].id);
                    }}
                    aria-label={tr(lang, 'Previous memory', 'અગાઉની યાદ', 'पिछली याद')}
                    className="absolute left-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (activeLightboxIdx + 1) % filteredItems.length;
                      onChangeLightboxItemId(filteredItems[nextIdx].id);
                    }}
                    aria-label={tr(lang, 'Next memory', 'આગળની યાદ', 'अगली याद')}
                    className="absolute right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {activeLightboxItem.mediaType === 'video' ? (
                <video
                  key={activeLightboxItem.id}
                  src={activeLightboxItem.url}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[68vh] object-contain"
                />
              ) : (
                <img
                  key={activeLightboxItem.id}
                  src={activeLightboxItem.url}
                  alt={activeLightboxItem.caption || tr(lang, 'Kutch trip photo', 'કચ્છ પ્રવાસનો ફોટો', 'कच्छ यात्रा की फ़ोटो')}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[68vh] object-contain"
                />
              )}
            </div>

            {/* Metadata, Edit Attachment & Crossed Controls */}
            <div className="p-5 sm:p-6 bg-[#1D1A17] text-[#FAF8F4]">
              {!editingInLightbox ? (
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#D6CEBE] mb-1">
                      <span className="font-mono-num text-[#F2B705]">
                        {stopLookup[activeLightboxItem.stopId]
                          ? t(stopLookup[activeLightboxItem.stopId].day.dateShort, lang)
                          : `Day ${activeLightboxItem.dayNumber}`}
                      </span>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeLightboxItemId(null);
                          onJumpToStop(activeLightboxItem.dayNumber, activeLightboxItem.stopId);
                        }}
                        className="inline-flex items-center gap-1 text-[#FAF8F4] font-semibold hover:underline cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#F2B705]" />
                        <span>
                          {stopLookup[activeLightboxItem.stopId]
                            ? t(stopLookup[activeLightboxItem.stopId].stop.title, lang)
                            : activeLightboxItem.stopId}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-sm text-[#FAF8F4]/90 mt-1">
                      {activeLightboxItem.caption ||
                        tr(lang, 'No caption added yet.', 'હજી કોઈ કેપ્શન ઉમેર્યું નથી.', 'अभी तक कोई कैप्शन नहीं जोड़ा गया है।')}
                    </p>
                    {captionError && (
                      <p className="mt-1.5 text-xs text-[#F39B87]">{captionError}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeLightboxItem.mediaType === 'photo' && (
                      <button
                        type="button"
                        disabled={captionGenerating}
                        onClick={() => void handleGenerateAiCaption(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] hover:bg-[#AA3720] disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                      >
                        {captionGenerating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {captionGenerating
                            ? tr(lang, 'Writing…', 'લખાઈ રહ્યું છે…', 'लिख रहे हैं…')
                            : tr(lang, 'AI Story Caption', 'AI સ્ટોરી કેપ્શન', 'AI स्टोरी कैप्शन')}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleStopCrossed(activeLightboxItem.stopId)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        crossedStops[activeLightboxItem.stopId]
                          ? 'bg-[#2E634D] text-white'
                          : 'bg-white/10 text-[#FAF8F4] hover:bg-white/20'
                      }`}
                    >
                      {crossedStops[activeLightboxItem.stopId] ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Circle className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {crossedStops[activeLightboxItem.stopId]
                          ? tr(lang, 'Place Crossed', 'સ્થળ પૂર્ણ', 'स्थान पूर्ण')
                          : tr(lang, 'Mark Place Crossed', 'સ્થળ પૂર્ણ માર્ક કરો', 'स्थान पूर्ण चिह्नित करें')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingInLightbox(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Edit Place / Caption', 'એડિટ કરો', 'स्थान / कैप्शन बदलें')}</span>
                    </button>

                    {confirmDeleteId === activeLightboxItem.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDeleteActiveItem()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] hover:bg-[#AA3720] text-xs font-semibold text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{tr(lang, 'Confirm Delete', 'કન્ફર્મ ડિલીટ', 'हटाना कन्फ़र्म करें')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeLightboxItem.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#C4452B]/80 text-xs font-medium text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{tr(lang, 'Delete', 'ડિલીટ', 'हटाएँ')}</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={editDay}
                      onChange={(e) => {
                        const nextDay = Number(e.target.value);
                        setEditDay(nextDay);
                        const d = tripDays.find((td) => td.dayNumber === nextDay);
                        if (d?.stops[0]) setEditStopId(d.stops[0].id);
                      }}
                      className="rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      {tripDays.map((d) => (
                        <option key={d.dayNumber} value={d.dayNumber} className="text-[#1D1A17]">
                          {t(d.dateShort, lang)} — {t(d.title, lang)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={editStopId}
                      onChange={(e) => setEditStopId(e.target.value)}
                      className="rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      {editDayObj.stops.map((s) => (
                        <option key={s.id} value={s.id} className="text-[#1D1A17]">
                          {t(s.title, lang)}
                        </option>
                      ))}
                      <option value={ADD_NEW_PLACE_VALUE} className="text-[#1D1A17]">
                        {tr(lang, '+ Add new place to timeline…', '+ ટાઇમલાઇનમાં નવું સ્થળ ઉમેરો…', '+ टाइमलाइन में नया स्थान जोड़ें…')}
                      </option>
                    </select>
                  </div>

                  {editStopId === ADD_NEW_PLACE_VALUE && (
                    <input
                      type="text"
                      value={editNewPlaceName}
                      onChange={(e) => setEditNewPlaceName(e.target.value)}
                      placeholder={tr(lang, 'New place name…', 'નવા સ્થળનું નામ…', 'नए स्थान का नाम…')}
                      className="w-full rounded-lg bg-white/10 border border-[#F2B705]/60 px-3 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none"
                    />
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={editCaption}
                      onChange={(e) => setEditCaption(e.target.value)}
                      maxLength={280}
                      placeholder={tr(lang, 'Caption…', 'કેપ્શન…', 'कैप्शन…')}
                      className="flex-1 rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none"
                    />
                    {activeLightboxItem.mediaType === 'photo' && (
                      <button
                        type="button"
                        disabled={captionGenerating}
                        onClick={() => void handleGenerateAiCaption(false)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-[#F4B972] cursor-pointer whitespace-nowrap"
                      >
                        {captionGenerating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{tr(lang, 'Draft with AI', 'AI થી લખો', 'AI से लिखें')}</span>
                      </button>
                    )}
                  </div>
                  {captionError && (
                    <p className="text-xs text-[#F39B87]">{captionError}</p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingInLightbox(false)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
                    >
                      {tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')}
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => void handleSaveLightboxEdit()}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2E634D] hover:bg-[#24503E] text-xs font-semibold text-white cursor-pointer"
                    >
                      {savingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>{tr(lang, 'Save Changes', 'સેવ કરો', 'बदलाव सहेजें')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
