import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Film,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { UI_COPY, t, tr } from '../../data/tripData';
import type { AddCustomStopInput, UploadGalleryFilesInput } from '../../hooks/useTripStorage';
import { companionGateway } from '../../infrastructure/api/companionGateway';
import type {
  CrossedStopRecord,
  CustomTripStop,
  GalleryMediaItem,
  Lang,
  StopKind,
  TripDay,
} from '../../types/trip';
import { encodePhotoSourceToJpegBase64 } from '../../utils/imageEncoding';

export const ADD_NEW_PLACE_VALUE = '__ADD_NEW_PLACE__';

const ALLOWED_CLIENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

interface PendingUploadFile {
  id: string;
  file: File;
  previewUrl: string;
  isVideo: boolean;
}

interface GalleryUploadComposerProps {
  lang: Lang;
  tripDays: TripDay[];
  crossedStops: Record<string, CrossedStopRecord>;
  isOpen: boolean;
  uploadTarget: { dayNumber: number; stopId: string; nonce: number } | null;
  onAddCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop>;
  onUploadFiles: (input: UploadGalleryFilesInput) => Promise<GalleryMediaItem[]>;
  onJumpToStop: (dayNumber: number, stopId: string) => void;
}

export function GalleryUploadComposer({
  lang,
  tripDays,
  crossedStops,
  isOpen,
  uploadTarget,
  onAddCustomStop,
  onUploadFiles,
  onJumpToStop,
}: GalleryUploadComposerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<PendingUploadFile[]>([]);
  const [uploadDay, setUploadDay] = useState<number>(1);
  const [uploadStopId, setUploadStopId] = useState<string>(tripDays[0]?.stops[0]?.id ?? '');
  const [caption, setCaption] = useState('');

  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceTime, setNewPlaceTime] = useState('');
  const [newPlaceKind, setNewPlaceKind] = useState<StopKind>('sightseeing');
  const [newPlaceNote, setNewPlaceNote] = useState('');
  const [markNewPlaceCrossed, setMarkNewPlaceCrossed] = useState(true);

  const [isUploading, setIsUploading] = useState(false);
  const [isCaptioning, setIsCaptioning] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<{
    message: string;
    dayNumber: number;
    stopId: string;
  } | null>(null);

  const selectedUploadDayObj = useMemo(
    () => tripDays.find((d) => d.dayNumber === uploadDay) ?? tripDays[0],
    [tripDays, uploadDay],
  );

  useEffect(() => {
    if (!uploadTarget) return;
    setUploadDay(uploadTarget.dayNumber);
    setUploadStopId(uploadTarget.stopId);
    setUploadError(null);
  }, [uploadTarget]);

  useEffect(() => {
    if (uploadStopId === ADD_NEW_PLACE_VALUE) return;
    const exists = selectedUploadDayObj.stops.some((s) => s.id === uploadStopId);
    if (!exists && selectedUploadDayObj.stops[0]) {
      setUploadStopId(selectedUploadDayObj.stops[0].id);
    }
  }, [selectedUploadDayObj, uploadStopId]);

  useEffect(() => {
    return () => {
      pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSelectedFiles = (fileList: FileList | File[]) => {
    setUploadError(null);
    const incoming = Array.from(fileList);
    const rejected: string[] = [];
    const accepted: PendingUploadFile[] = [];

    for (const file of incoming) {
      const normalizedType =
        file.type || (file.name.toLowerCase().endsWith('.mov') ? 'video/quicktime' : '');
      if (!ALLOWED_CLIENT_TYPES.has(normalizedType)) {
        rejected.push(file.name);
        continue;
      }
      if (file.size > 50 * 1024 * 1024) {
        rejected.push(`${file.name} (>50 MB)`);
        continue;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        isVideo: normalizedType.startsWith('video/'),
      });
    }

    if (rejected.length > 0) {
      setUploadError(
        tr(
          lang,
          `Skipped unsupported or oversized file(s): ${rejected.join(', ')}. Supported: JPG, PNG, WebP, GIF, MP4, WebM, MOV up to 50 MB.`,
          `અસમર્થિત અથવા મોટી ફાઇલ છોડી દીધી: ${rejected.join(', ')}. માન્ય: JPG, PNG, WebP, GIF, MP4, WebM, MOV (૫૦ MB સુધી).`,
          `असमर्थित या बहुत बड़ी फ़ाइल छोड़ी गई: ${rejected.join(', ')}। समर्थित: JPG, PNG, WebP, GIF, MP4, WebM, MOV (50 MB तक)।`,
        ),
      );
    }

    if (accepted.length > 0) {
      setPendingFiles((prev) => [...prev, ...accepted].slice(0, 12));
    }
  };

  const removePendingFile = (id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const firstPendingPhoto = useMemo(
    () => pendingFiles.find((pf) => !pf.isVideo) ?? null,
    [pendingFiles],
  );

  const handleAutoWriteCaption = async () => {
    if (!firstPendingPhoto || isCaptioning) return;
    setUploadError(null);
    setIsCaptioning(true);
    try {
      const { imageBase64, mimeType } = await encodePhotoSourceToJpegBase64(firstPendingPhoto.file);
      const stopMatch = selectedUploadDayObj.stops.find((s) => s.id === uploadStopId);
      const stopTitle =
        uploadStopId === ADD_NEW_PLACE_VALUE
          ? newPlaceName.trim() || `Day ${uploadDay} Kutch Stop`
          : stopMatch
            ? t(stopMatch.title, lang)
            : `Day ${uploadDay} Kutch Stop`;

      const res = await companionGateway.captionPhoto({
        imageBase64,
        mimeType,
        lang,
        dayNumber: uploadDay,
        dayTitle: t(selectedUploadDayObj.title, lang),
        stopTitle,
        existingNote: caption.trim() || undefined,
      });
      setCaption(res.caption);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : tr(
              lang,
              'Could not auto-write a caption right now.',
              'અત્યારે AI કેપ્શન લખી શકાયું નથી.',
              'अभी AI कैप्शन नहीं लिखा जा सका।',
            ),
      );
    } finally {
      setIsCaptioning(false);
    }
  };

  const handleSubmitUpload = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setUploadSuccess(null);

    if (pendingFiles.length === 0) {
      setUploadError(
        tr(
          lang,
          'Please select at least one photo or video to upload.',
          'કૃપા કરીને અપલોડ કરવા માટે ઓછામાં ઓછો એક ફોટો અથવા વિડિયો પસંદ કરો.',
          'कृपया अपलोड करने के लिए कम से कम एक फ़ोटो या वीडियो चुनें।',
        ),
      );
      return;
    }

    let resolvedStopId = uploadStopId;
    let createdPlaceTitle: string | null = null;

    setIsUploading(true);
    try {
      if (uploadStopId === ADD_NEW_PLACE_VALUE) {
        const trimmedName = newPlaceName.trim();
        if (trimmedName.length < 2) {
          setUploadError(
            tr(
              lang,
              'Enter the missing place name to add it to the timeline.',
              'ટાઇમલાઇનમાં ઉમેરવા માટે નવા સ્થળનું નામ લખો.',
              'टाइमलाइन में जोड़ने के लिए नए स्थान का नाम लिखें।',
            ),
          );
          setIsUploading(false);
          return;
        }

        const created = await onAddCustomStop({
          dayNumber: uploadDay,
          title: trimmedName,
          time: newPlaceTime.trim() || 'Flexible',
          kind: newPlaceKind,
          note: newPlaceNote.trim(),
          markCrossed: markNewPlaceCrossed,
        });
        resolvedStopId = created.id;
        createdPlaceTitle = trimmedName;
      }

      setUploadProgress({ done: 0, total: pendingFiles.length });
      await onUploadFiles({
        files: pendingFiles.map((pf) => pf.file),
        dayNumber: uploadDay,
        stopId: resolvedStopId,
        caption: caption.trim(),
        onProgress: (done, total) => setUploadProgress({ done, total }),
      });

      pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
      setPendingFiles([]);
      setCaption('');
      if (createdPlaceTitle) {
        setUploadStopId(resolvedStopId);
        setNewPlaceName('');
        setNewPlaceTime('');
        setNewPlaceNote('');
      }

      setUploadSuccess({
        dayNumber: uploadDay,
        stopId: resolvedStopId,
        message: createdPlaceTitle
          ? tr(
              lang,
              `Added "${createdPlaceTitle}" to Day ${uploadDay} timeline and uploaded your memories!`,
              `દિવસ ${uploadDay} ની ટાઇમલાઇનમાં "${createdPlaceTitle}" ઉમેર્યું અને ફોટા/વિડિયો સેવ થયા!`,
              `दिन ${uploadDay} की टाइमलाइन में "${createdPlaceTitle}" जोड़ा गया और आपकी यादें अपलोड हो गईं!`,
            )
          : tr(
              lang,
              'Your photos & videos are now in the family gallery!',
              'તમારા ફોટા અને વિડિયો પરિવારની ગેલેરીમાં ઉમેરાઈ ગયા છે!',
              'आपके फ़ोटो और वीडियो पारिवारिक गैलरी में जुड़ गए हैं!',
            ),
      });
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : tr(
              lang,
              'Upload failed. Please try again.',
              'અપલોડ નિષ્ફળ ગયું. ફરી પ્રયાસ કરો.',
              'अपलोड विफल रहा। कृपया फिर से प्रयास करें।',
            ),
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.form
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22 }}
          onSubmit={(e) => void handleSubmitUpload(e)}
          className="mb-10 overflow-hidden"
        >
          <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 shadow-[0_8px_24px_rgba(29,26,23,0.04)] dark:shadow-none">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Dropzone & Selected File Thumbnails */}
              <div className="lg:col-span-6 flex flex-col">
                <label className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-2">
                  {tr(lang, '1. Choose Photos or Videos', '૧. ફોટા અથવા વિડિયો પસંદ કરો', '1. फ़ोटो या वीडियो चुनें')}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => {
                    if (e.target.files) addSelectedFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files) addSelectedFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? 'border-[#C4452B] bg-[#FBECE8]/60 dark:bg-[#2E1814]/80'
                      : 'border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] hover:border-[#1D3557]/50 dark:hover:border-[#88B4EB]/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-center mx-auto mb-3 text-[#C4452B] dark:text-[#F07C62]">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(
                      lang,
                      'Click to browse or drag & drop photos & videos',
                      'ફોટા અને વિડિયો પસંદ કરવા અહીં ક્લિક કરો અથવા ખેંચીને મૂકો',
                      'फ़ोटो और वीडियो चुनने के लिए क्लिक करें या ड्रैग-एंड-ड्रॉप करें',
                    )}
                  </p>
                  <p className="mt-1 text-xs text-[#847A6D] dark:text-[#9A9083]">
                    {tr(
                      lang,
                      'JPG, PNG, WebP, GIF, MP4, WebM, MOV · up to 50 MB each',
                      'JPG, PNG, WebP, GIF, MP4, WebM, MOV · દરેક ૫૦ MB સુધી',
                      'JPG, PNG, WebP, GIF, MP4, WebM, MOV · प्रत्येक 50 MB तक',
                    )}
                  </p>
                </div>

                {pendingFiles.length > 0 && (
                  <div className="mt-3.5 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {pendingFiles.map((pf) => (
                      <div
                        key={pf.id}
                        className="relative aspect-square rounded-xl overflow-hidden border border-[#E4DBCB] bg-[#1D1A17]"
                      >
                        {pf.isVideo ? (
                          <>
                            <video
                              src={pf.previewUrl}
                              muted
                              playsInline
                              className="w-full h-full object-cover opacity-85"
                            />
                            <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono-num text-white flex items-center gap-1">
                              <Film className="w-2.5 h-2.5" />
                              VID
                            </span>
                          </>
                        ) : (
                          <img
                            src={pf.previewUrl}
                            alt={pf.file.name}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            removePendingFile(pf.id);
                          }}
                          aria-label={tr(lang, 'Remove selected file', 'પસંદ કરેલી ફાઇલ હટાવો', 'चुनी गई फ़ाइल हटाएँ')}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white hover:bg-[#C4452B] flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: Attach Itinerary Place (or Add Missing Place to Timeline) */}
              <div className="lg:col-span-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="gallery-upload-day"
                      className="block text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1.5"
                    >
                      {tr(lang, '2. Select Trip Day', '૨. પ્રવાસનો દિવસ પસંદ કરો', '2. यात्रा का दिन चुनें')}
                    </label>
                    <select
                      id="gallery-upload-day"
                      value={uploadDay}
                      onChange={(e) => setUploadDay(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    >
                      {tripDays.map((day) => (
                        <option key={day.dayNumber} value={day.dayNumber}>
                          {t(day.dateShort, lang)} — {t(day.title, lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="gallery-upload-stop"
                      className="block text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1.5"
                    >
                      {tr(lang, '3. Attach Place from Itinerary', '૩. ટાઇમલાઇનનું સ્થળ જોડો', '3. यात्रा का स्थान जोड़ें')}
                    </label>
                    <select
                      id="gallery-upload-stop"
                      value={uploadStopId}
                      onChange={(e) => setUploadStopId(e.target.value)}
                      className="w-full rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    >
                      {selectedUploadDayObj.stops.map((stop, idx) => (
                        <option key={stop.id} value={stop.id}>
                          {crossedStops[stop.id] ? '✓ ' : ''}
                          {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                          {stop.isCustom ? ' ★' : ''}
                        </option>
                      ))}
                      <option value={ADD_NEW_PLACE_VALUE}>
                        {tr(
                          lang,
                          '+ Place missing? Add new place to timeline…',
                          '+ સ્થળ નથી? ટાઇમલાઇનમાં નવું સ્થળ ઉમેરો…',
                          '+ स्थान सूची में नहीं है? टाइमलाइन में नया स्थान जोड़ें…',
                        )}
                      </option>
                    </select>
                  </div>
                </div>

                {/* Quick Missing Place Creator when place isn't in itinerary */}
                {uploadStopId === ADD_NEW_PLACE_VALUE && (
                  <div className="rounded-xl border border-[#E5D3B3] dark:border-[#4D3B1D] bg-[#FCF8EE] dark:bg-[#231D13] p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#9A5810] dark:text-[#F4C983]">
                      <Plus className="w-4 h-4" />
                      <span>
                        {tr(
                          lang,
                          `Add Missing Place to Day ${uploadDay} Timeline`,
                          `દિવસ ${uploadDay} ની ટાઇમલાઇનમાં નવું સ્થળ ઉમેરો`,
                          `दिन ${uploadDay} की टाइमलाइन में नया स्थान जोड़ें`,
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newPlaceName}
                        onChange={(e) => setNewPlaceName(e.target.value)}
                        maxLength={120}
                        placeholder={tr(
                          lang,
                          'Place name (e.g., Bhujodi Craft Café)',
                          'સ્થળનું નામ (જેમ કે, ભુજોડી ક્રાફ્ટ કાફે)',
                          'स्थान का नाम (उदा. भुजोड़ी क्राफ्ट कैफ़े)',
                        )}
                        className="w-full rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={newPlaceTime}
                          onChange={(e) => setNewPlaceTime(e.target.value)}
                          maxLength={32}
                          placeholder={tr(lang, 'Time (4:30 PM)', 'સમય (4:30 PM)', 'समय (4:30 PM)')}
                          className="w-full rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                        />
                        <select
                          value={newPlaceKind}
                          onChange={(e) => setNewPlaceKind(e.target.value as StopKind)}
                          className="w-full rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-2.5 py-2 text-xs text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                        >
                          {(['sightseeing', 'temple', 'break', 'stay', 'cng'] as const).map((k) => (
                            <option key={k} value={k}>
                              {t(UI_COPY.itinerary.stopTypes[k], lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={newPlaceNote}
                      onChange={(e) => setNewPlaceNote(e.target.value)}
                      maxLength={240}
                      placeholder={tr(
                        lang,
                        'Short note or landmark (optional)',
                        'ટૂંકી નોંધ અથવા સરનામું (વૈકલ્પિક)',
                        'संक्षिप्त नोट या लैंडमार्क (वैकल्पिक)',
                      )}
                      className="w-full rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2E634D] dark:text-[#8CD4B5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markNewPlaceCrossed}
                        onChange={(e) => setMarkNewPlaceCrossed(e.target.checked)}
                        className="rounded border-[#2E634D] accent-[#2E634D] w-4 h-4"
                      />
                      <span>
                        {tr(
                          lang,
                          'Also mark this new place as crossed on the timeline',
                          'આ નવા સ્થળને ટાઇમલાઇન પર પૂર્ણ (Crossed) માર્ક કરો',
                          'इस नए स्थान को टाइमलाइन पर पूर्ण (Crossed) भी चिह्नित करें',
                        )}
                      </span>
                    </label>
                  </div>
                )}

                {/* Memory Caption */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="gallery-upload-caption"
                      className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]"
                    >
                      {tr(
                        lang,
                        '4. Caption / Memory Note (Optional)',
                        '૪. કેપ્શન / યાદગાર નોંધ (વૈકલ્પિક)',
                        '4. कैप्शन / यादगार नोट (वैकल्पिक)',
                      )}
                    </label>
                    <button
                      type="button"
                      disabled={!firstPendingPhoto || isCaptioning || isUploading}
                      onClick={() => void handleAutoWriteCaption()}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[11px] font-semibold text-[#9A3412] dark:text-[#F07C62] hover:bg-[#EFEAE0] dark:hover:bg-[#2D2721] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isCaptioning ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isCaptioning
                          ? tr(lang, 'Writing story…', 'વાર્તા લખાઈ રહી છે…', 'कहानी लिख रहे हैं…')
                          : tr(lang, 'AI Story Caption', 'AI સ્ટોરી કેપ્શન', 'AI स्टोरी कैप्शन')}
                      </span>
                    </button>
                  </div>
                  <input
                    id="gallery-upload-caption"
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={280}
                    placeholder={tr(
                      lang,
                      'e.g., Sunset giggles at White Rann with Nani & Nanaji!',
                      'જેમ કે, નાની-નાનાજી સાથે સફેદ રણમાં સૂર્યાસ્તની મજા!',
                      'उदा. नानी-नानाजी के साथ सफ़ेद रण में सूर्यास्त की हँसी-खुशी!',
                    )}
                    className="w-full rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                </div>

                {uploadError && (
                  <div className="rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-3.5 py-2.5 text-xs text-[#A23620] dark:text-[#F39B87] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {uploadSuccess && (
                  <div className="rounded-xl bg-[#EEF5F1] dark:bg-[#162921] border border-[#CBE0D4] dark:border-[#29493B] px-3.5 py-2.5 text-xs text-[#2E634D] dark:text-[#8CD4B5] flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {uploadSuccess.message}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToStop(uploadSuccess.dayNumber, uploadSuccess.stopId)}
                      className="inline-flex items-center gap-1 font-semibold text-[#1D3557] dark:text-[#9BC0EE] hover:underline cursor-pointer"
                    >
                      <span>{tr(lang, 'View on Timeline', 'ટાઇમલાઇન પર જુઓ', 'टाइमलाइन पर देखें')}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#847A6D] dark:text-[#9A9083]">
                    {pendingFiles.length > 0
                      ? tr(
                          lang,
                          `${pendingFiles.length} file${pendingFiles.length === 1 ? '' : 's'} ready`,
                          `${pendingFiles.length} ફાઇલ તૈયાર`,
                          `${pendingFiles.length} फ़ाइल तैयार`,
                        )
                      : tr(
                          lang,
                          'Select photos or videos on the left',
                          'ડાબી બાજુથી ફોટા અથવા વિડિયો પસંદ કરો',
                          'बाईं ओर से फ़ोटो या वीडियो चुनें',
                        )}
                  </span>

                  <button
                    type="submit"
                    disabled={isUploading || pendingFiles.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] hover:bg-[#162944] dark:hover:bg-[#345C92] text-[#FAF8F4] text-sm font-medium disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {uploadProgress
                            ? `${uploadProgress.done}/${uploadProgress.total}…`
                            : tr(lang, 'Uploading…', 'અપલોડ થઈ રહ્યું છે…', 'अपलोड हो रहा है…')}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadStopId === ADD_NEW_PLACE_VALUE
                            ? tr(lang, 'Add Place & Upload', 'સ્થળ ઉમેરો અને અપલોડ કરો', 'स्थान जोड़ें व अपलोड करें')
                            : tr(lang, 'Save to Gallery', 'ગેલેરીમાં સેવ કરો', 'गैलरी में सहेजें')}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
