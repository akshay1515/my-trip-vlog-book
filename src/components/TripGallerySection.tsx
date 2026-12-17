import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Edit3,
  Film,
  Filter,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  MapPin,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { UI_COPY, t, tr } from '../data/tripData';
import type { AddCustomStopInput, UploadGalleryFilesInput } from '../hooks/useTripStorage';
import type {
  CrossedStopRecord,
  CustomTripStop,
  GalleryMediaItem,
  Lang,
  StopKind,
  TripDay,
  TripStop,
} from '../types/trip';
import { CaricatureAvatar } from './Caricatures';

const ADD_NEW_PLACE_VALUE = '__ADD_NEW_PLACE__';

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

interface TripGallerySectionProps {
  lang: Lang;
  tripDays: TripDay[];
  galleryItems: GalleryMediaItem[];
  crossedStops: Record<string, CrossedStopRecord>;
  onToggleStopCrossed: (stopId: string) => void;
  onAddCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop>;
  onUploadFiles: (input: UploadGalleryFilesInput) => Promise<GalleryMediaItem[]>;
  onUpdateMedia: (
    id: string,
    updates: { caption?: string; dayNumber?: number; stopId?: string },
  ) => Promise<GalleryMediaItem>;
  onDeleteMedia: (id: string) => Promise<void>;
  onJumpToStop: (dayNumber: number, stopId: string) => void;
  onBackToItinerary?: () => void;
  uploadTarget: { dayNumber: number; stopId: string; nonce: number } | null;
  activeLightboxItemId: string | null;
  onChangeLightboxItemId: (id: string | null) => void;
}

export function TripGallerySection({
  lang,
  tripDays,
  galleryItems,
  crossedStops,
  onToggleStopCrossed,
  onAddCustomStop,
  onUploadFiles,
  onUpdateMedia,
  onDeleteMedia,
  onJumpToStop,
  onBackToItinerary,
  uploadTarget,
  activeLightboxItemId,
  onChangeLightboxItemId,
}: TripGallerySectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Upload composer state
  const [composerOpen, setComposerOpen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<PendingUploadFile[]>([]);
  const [uploadDay, setUploadDay] = useState<number>(1);
  const [uploadStopId, setUploadStopId] = useState<string>(tripDays[0]?.stops[0]?.id ?? '');
  const [caption, setCaption] = useState('');

  // Inline "Add missing place to timeline" state
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceTime, setNewPlaceTime] = useState('');
  const [newPlaceKind, setNewPlaceKind] = useState<StopKind>('sightseeing');
  const [newPlaceNote, setNewPlaceNote] = useState('');
  const [markNewPlaceCrossed, setMarkNewPlaceCrossed] = useState(true);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<{
    message: string;
    dayNumber: number;
    stopId: string;
  } | null>(null);

  // Gallery filter & sort state
  const [filterMediaType, setFilterMediaType] = useState<'all' | 'photo' | 'video'>('all');
  const [filterDay, setFilterDay] = useState<number | 'all'>('all');
  const [filterStopId, setFilterStopId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'trip_day' | 'stop_order' | 'stop_alpha' | 'oldest'>('trip_day');

  // Lightbox edit & delete state
  const [editingInLightbox, setEditingInLightbox] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editDay, setEditDay] = useState(1);
  const [editStopId, setEditStopId] = useState('');
  const [editNewPlaceName, setEditNewPlaceName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Fast stop lookup map across all days (including custom timeline stops)
  const stopLookup = useMemo(() => {
    const map: Record<string, { stop: TripStop; day: TripDay }> = {};
    for (const day of tripDays) {
      for (const stop of day.stops) {
        map[stop.id] = { stop, day };
      }
    }
    return map;
  }, [tripDays]);

  const selectedUploadDayObj = useMemo(
    () => tripDays.find((d) => d.dayNumber === uploadDay) ?? tripDays[0],
    [tripDays, uploadDay],
  );

  // Sync upload composer when user clicks "+ Add Photos / Video" on a specific stop card
  useEffect(() => {
    if (!uploadTarget) return;
    setComposerOpen(true);
    setUploadDay(uploadTarget.dayNumber);
    setUploadStopId(uploadTarget.stopId);
    setUploadError(null);
  }, [uploadTarget]);

  // Keep selected uploadStopId valid when uploadDay changes
  useEffect(() => {
    if (uploadStopId === ADD_NEW_PLACE_VALUE) return;
    const exists = selectedUploadDayObj.stops.some((s) => s.id === uploadStopId);
    if (!exists && selectedUploadDayObj.stops[0]) {
      setUploadStopId(selectedUploadDayObj.stops[0].id);
    }
  }, [selectedUploadDayObj, uploadStopId]);

  // Clean up preview blob URLs on unmount
  useEffect(() => {
    return () => {
      pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    let photos = 0;
    let videos = 0;
    const uniqueStops = new Set<string>();
    for (const item of galleryItems) {
      if (item.mediaType === 'video') videos += 1;
      else photos += 1;
      uniqueStops.add(item.stopId);
    }
    return { photos, videos, places: uniqueStops.size };
  }, [galleryItems]);

  const stopOrderMap = useMemo(() => {
    const map: Record<string, { dayNumber: number; stopIndex: number; title: string }> = {};
    for (const day of tripDays) {
      day.stops.forEach((stop, idx) => {
        map[stop.id] = {
          dayNumber: day.dayNumber,
          stopIndex: idx,
          title: t(stop.title, lang),
        };
      });
    }
    return map;
  }, [tripDays, lang]);

  const countByDay = useMemo(() => {
    const map: Record<number, number> = {};
    for (const item of galleryItems) {
      map[item.dayNumber] = (map[item.dayNumber] ?? 0) + 1;
    }
    return map;
  }, [galleryItems]);

  const countByStop = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of galleryItems) {
      map[item.stopId] = (map[item.stopId] ?? 0) + 1;
    }
    return map;
  }, [galleryItems]);

  const filteredItems = useMemo(() => {
    const matching = galleryItems.filter((item) => {
      if (filterMediaType !== 'all' && item.mediaType !== filterMediaType) return false;
      if (filterDay !== 'all' && item.dayNumber !== filterDay) return false;
      if (filterStopId !== 'all' && item.stopId !== filterStopId) return false;
      return true;
    });

    return [...matching].sort((a, b) => {
      if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      if (sortBy === 'oldest') {
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (sortBy === 'stop_alpha') {
        const titleA = stopOrderMap[a.stopId]?.title ?? a.stopId;
        const titleB = stopOrderMap[b.stopId]?.title ?? b.stopId;
        return titleA.localeCompare(titleB) || b.createdAt.localeCompare(a.createdAt);
      }
      if (sortBy === 'stop_order') {
        const orderA = stopOrderMap[a.stopId];
        const orderB = stopOrderMap[b.stopId];
        const dayDiff = (orderA?.dayNumber ?? a.dayNumber) - (orderB?.dayNumber ?? b.dayNumber);
        if (dayDiff !== 0) return dayDiff;
        const idxDiff = (orderA?.stopIndex ?? 999) - (orderB?.stopIndex ?? 999);
        if (idxDiff !== 0) return idxDiff;
        return a.createdAt.localeCompare(b.createdAt);
      }
      // 'trip_day': Day 1 -> Day 6, then timeline stop order, then newest first within stop
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      const idxA = stopOrderMap[a.stopId]?.stopIndex ?? 999;
      const idxB = stopOrderMap[b.stopId]?.stopIndex ?? 999;
      if (idxA !== idxB) return idxA - idxB;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [galleryItems, filterMediaType, filterDay, filterStopId, sortBy, stopOrderMap]);

  const hasActiveFilter =
    filterMediaType !== 'all' || filterDay !== 'all' || filterStopId !== 'all';

  const activeLightboxIdx = useMemo(
    () => (activeLightboxItemId ? filteredItems.findIndex((i) => i.id === activeLightboxItemId) : -1),
    [activeLightboxItemId, filteredItems],
  );
  const activeLightboxItem =
    activeLightboxIdx >= 0
      ? filteredItems[activeLightboxIdx]
      : activeLightboxItemId
        ? galleryItems.find((i) => i.id === activeLightboxItemId) ?? null
        : null;

  useEffect(() => {
    if (!activeLightboxItem) {
      setEditingInLightbox(false);
      setConfirmDeleteId(null);
      return;
    }
    setEditCaption(activeLightboxItem.caption);
    setEditDay(activeLightboxItem.dayNumber);
    setEditStopId(activeLightboxItem.stopId);
    setEditNewPlaceName('');
    setEditingInLightbox(false);
    setConfirmDeleteId(null);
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

  const handleSubmitUpload = async (e: React.FormEvent) => {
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

  const editDayObj = tripDays.find((d) => d.dayNumber === editDay) ?? tripDays[0];

  return (
    <section id="gallery" className="py-10 lg:py-14 min-h-[75vh] bg-[#FAF8F4] dark:bg-[#12100E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {onBackToItinerary && (
          <div className="mb-6">
            <button
              type="button"
              onClick={onBackToItinerary}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {tr(
                  lang,
                  'Back to 6-Day Kutch Itinerary',
                  '૬-દિવસના કચ્છ પ્રવાસ પ્લાન પર પાછા જાઓ',
                  '6-दिन की कच्छ यात्रा योजना पर वापस जाएँ',
                )}
              </span>
            </button>
          </div>
        )}

        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#C4452B] dark:text-[#F07C62] mb-2">
              {tr(
                lang,
                'Family Trip Memories · 19–24 Dec 2026',
                'પરિવાર પ્રવાસ યાદો · ૧૯–૨૪ ડિસે. ૨૦૨૬',
                'पारिवारिक यात्रा की यादें · 19–24 दिसंबर 2026',
              )}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(lang, 'Photo & Video Gallery', 'ફોટો અને વિડિયો ગેલેરી', 'फ़ोटो और वीडियो गैलरी')}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Upload your Kutch trip photos and videos and attach them to any itinerary stop. Visited a surprise spot? Add it right here and it joins your timeline automatically.',
                'તમારા કચ્છ પ્રવાસના ફોટા અને વિડિયો અપલોડ કરો અને કોઈપણ સ્થળ સાથે જોડો. કોઈ નવું સ્થળ જોયું હોય તો અહીંથી સીધું ટાઇમલાઇનમાં ઉમેરી શકો છો.',
                'अपनी कच्छ यात्रा के फ़ोटो और वीडियो अपलोड करें और उन्हें किसी भी स्टॉप से जोड़ें। कोई नया स्थान देखा? यहीं जोड़ें और वह अपने आप आपकी टाइमलाइन में जुड़ जाएगा।',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center -space-x-2">
              <CaricatureAvatar role="wife" size={48} animate={false} variant="sticker" tilt={-4} />
              <CaricatureAvatar role="toddler" size={54} animate variant="sticker" tilt={4} />
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen((open) => !open)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C4452B] hover:bg-[#AA3720] text-[#FAF8F4] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>
                {composerOpen
                  ? tr(lang, 'Hide Uploader', 'અપલોડર છુપાવો', 'अपलोडर छिपाएँ')
                  : tr(lang, 'Upload Photos / Videos', 'ફોટા / વિડિયો અપલોડ કરો', 'फ़ोटो / वीडियो अपलोड करें')}
              </span>
            </button>
          </div>
        </div>

        {/* Unboxed Stats Row */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] pb-6 mb-6 border-b border-[#E4DBCB] dark:border-[#302A24]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
            <ImageIcon className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
            <span className="font-mono-num font-semibold">{counts.photos}</span>{' '}
            {tr(lang, counts.photos === 1 ? 'Photo' : 'Photos', 'ફોટા', 'फ़ोटो')}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
            <Film className="w-4 h-4 text-[#1D3557] dark:text-[#88B4EB]" />
            <span className="font-mono-num font-semibold">{counts.videos}</span>{' '}
            {tr(lang, counts.videos === 1 ? 'Video' : 'Videos', 'વિડિયો', 'वीडियो')}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
            <MapPin className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
            <span className="font-mono-num font-semibold">{counts.places}</span>{' '}
            {tr(lang, counts.places === 1 ? 'Place Tagged' : 'Places Tagged', 'સ્થળો જોડ્યા', 'टैग किए गए स्थान')}
          </span>
        </div>

        {/* Upload & Place Attachment Composer */}
        <AnimatePresence initial={false}>
          {composerOpen && (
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
                      <label
                        htmlFor="gallery-upload-caption"
                        className="block text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1.5"
                      >
                        {tr(
                          lang,
                          '4. Caption / Memory Note (Optional)',
                          '૪. કેપ્શન / યાદગાર નોંધ (વૈકલ્પિક)',
                          '4. कैप्शन / यादगार नोट (वैकल्पिक)',
                        )}
                      </label>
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

        {/* Always-Visible Filter & Sort Toolbar (by Trip Day, Itinerary Stop, Sort Order & Media Type) */}
        <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mr-1">
                <Filter className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
                <span>{tr(lang, 'Filter & Sort', 'ફિલ્ટર અને ક્રમ', 'फ़िल्टर व क्रम')}</span>
              </span>

              {/* Trip Day Filter Dropdown */}
              <select
                aria-label={tr(lang, 'Filter gallery by trip day', 'દિવસ પ્રમાણે ફિલ્ટર કરો', 'दिन के अनुसार फ़िल्टर करें')}
                value={filterDay}
                onChange={(e) => {
                  const val = e.target.value;
                  setFilterDay(val === 'all' ? 'all' : Number(val));
                  setFilterStopId('all');
                }}
                className="rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              >
                <option value="all">{tr(lang, 'All 6 Trip Days', 'બધા ૬ દિવસ', 'सभी 6 दिन')}</option>
                {tripDays.map((d) => {
                  const cnt = countByDay[d.dayNumber] ?? 0;
                  return (
                    <option key={d.dayNumber} value={d.dayNumber}>
                      {t(d.dateShort, lang)}
                      {cnt > 0 ? ` (${cnt})` : ''}
                    </option>
                  );
                })}
              </select>

              {/* Itinerary Stop Filter Dropdown (all stops, grouped by day when All Days selected) */}
              <select
                aria-label={tr(lang, 'Filter gallery by itinerary stop', 'સ્થળ પ્રમાણે ફિલ્ટર કરો', 'स्थान के अनुसार फ़िल्टर करें')}
                value={filterStopId}
                onChange={(e) => setFilterStopId(e.target.value)}
                className="rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] max-w-[260px] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              >
                <option value="all">
                  {tr(lang, 'All Itinerary Stops', 'બધા પ્રવાસ સ્થળો', 'सभी यात्रा स्थान')}
                </option>
                {filterDay === 'all'
                  ? tripDays.map((day) => (
                      <optgroup
                        key={day.dayNumber}
                        label={`${t(day.dateShort, lang)} — ${t(day.title, lang)}`}
                      >
                        {day.stops.map((stop, idx) => {
                          const cnt = countByStop[stop.id] ?? 0;
                          return (
                            <option key={stop.id} value={stop.id}>
                              {crossedStops[stop.id] ? '✓ ' : ''}
                              {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                              {cnt > 0 ? ` (${cnt})` : ''}
                            </option>
                          );
                        })}
                      </optgroup>
                    ))
                  : (tripDays.find((d) => d.dayNumber === filterDay)?.stops ?? []).map((stop, idx) => {
                      const cnt = countByStop[stop.id] ?? 0;
                      return (
                        <option key={stop.id} value={stop.id}>
                          {crossedStops[stop.id] ? '✓ ' : ''}
                          {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                          {cnt > 0 ? ` (${cnt})` : ''}
                        </option>
                      );
                    })}
              </select>

              {/* Sort By Dropdown (Trip Day, Itinerary Stop, or Upload Time) */}
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#847A6D] dark:text-[#9A9083] shrink-0" />
                <select
                  aria-label={tr(lang, 'Sort gallery items', 'ફોટા ક્રમબદ્ધ કરો', 'गैलरी क्रमबद्ध करें')}
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'newest' | 'trip_day' | 'stop_order' | 'stop_alpha' | 'oldest',
                    )
                  }
                  className="bg-transparent dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none cursor-pointer"
                >
                  <option value="trip_day">
                    {tr(lang, 'Sort: Trip Day (Day 1 → 6)', 'ક્રમ: પ્રવાસ દિવસ (૧ → ૬)', 'क्रम: यात्रा दिन (1 → 6)')}
                  </option>
                  <option value="stop_order">
                    {tr(lang, 'Sort: Itinerary Stop Order', 'ક્રમ: ટાઇમલાઇન સ્થળ ક્રમ', 'क्रम: टाइमलाइन स्थान क्रम')}
                  </option>
                  <option value="stop_alpha">
                    {tr(lang, 'Sort: Stop Name (A–Z)', 'ક્રમ: સ્થળ નામ (A–Z)', 'क्रम: स्थान का नाम (A–Z)')}
                  </option>
                  <option value="newest">
                    {tr(lang, 'Sort: Newest Uploaded', 'ક્રમ: સૌથી નવા અપલોડ', 'क्रम: सबसे नए अपलोड')}
                  </option>
                  <option value="oldest">
                    {tr(lang, 'Sort: Oldest Uploaded', 'ક્રમ: સૌથી જૂના અપલોડ', 'क्रम: सबसे पुराने अपलोड')}
                  </option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
              {/* Media Type Segmented Filter */}
              <div className="inline-flex items-center gap-1 p-1 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-lg border border-[#E4DBCB] dark:border-[#302A24]">
                {(
                  [
                    { id: 'all', label: tr(lang, 'All', 'બધું', 'सभी') },
                    { id: 'photo', label: tr(lang, 'Photos', 'ફોટા', 'फ़ोटो') },
                    { id: 'video', label: tr(lang, 'Videos', 'વિડિયો', 'वीडियो') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterMediaType(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      filterMediaType === tab.id
                        ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-2xs'
                        : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterMediaType('all');
                    setFilterDay('all');
                    setFilterStopId('all');
                  }}
                  className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] hover:underline whitespace-nowrap cursor-pointer"
                >
                  {tr(lang, 'Clear', 'રીસેટ', 'साफ़ करें')}
                </button>
              )}

              <span className="text-xs font-mono-num text-[#847A6D] dark:text-[#9A9083] whitespace-nowrap">
                {filteredItems.length} / {galleryItems.length}
              </span>
            </div>
          </div>
        </div>

        {/* Photo & Video Gallery Grid or Clean Empty State */}
        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-center mx-auto mb-3 text-[#C4452B] dark:text-[#F07C62]">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {galleryItems.length === 0
                ? tr(
                    lang,
                    'Your Kutch Photo & Video Album Awaits',
                    'તમારું કચ્છ ફોટો અને વિડિયો આલ્બમ તૈયાર છે',
                    'आपका कच्छ फ़ोटो और वीडियो एल्बम तैयार है',
                  )
                : tr(
                    lang,
                    'No memories match this filter',
                    'આ ફિલ્ટરમાં કોઈ ફોટા કે વિડિયો નથી',
                    'इस फ़िल्टर में कोई फ़ोटो या वीडियो नहीं है',
                  )}
            </h3>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B] max-w-md mx-auto">
              {galleryItems.length === 0
                ? tr(
                    lang,
                    'Upload photos or videos above and link them to any stop on your 6-day itinerary—or add new stops on the fly.',
                    'ઉપરથી ફોટા કે વિડિયો અપલોડ કરો અને ૬-દિવસની ટાઇમલાઇનના કોઈપણ સ્થળ સાથે જોડો.',
                    'ऊपर से फ़ोटो या वीडियो अपलोड करें और उन्हें अपनी 6-दिन की टाइमलाइन के किसी भी स्थान से जोड़ें।',
                  )
                : tr(
                    lang,
                    'Try switching to All Days or All Places to see your uploaded family memories.',
                    'તમામ અપલોડ કરેલા ફોટા જોવા માટે બધા દિવસ પસંદ કરો.',
                    'अपनी सभी अपलोड की गई यादें देखने के लिए सभी दिन या सभी स्थान चुनें।',
                  )}
            </p>
            {galleryItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterMediaType('all');
                  setFilterDay('all');
                  setFilterStopId('all');
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-medium cursor-pointer"
              >
                {tr(lang, 'Show All Memories', 'બધી યાદો જુઓ', 'सभी यादें देखें')}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const found = stopLookup[item.stopId];
              const placeTitle = found ? t(found.stop.title, lang) : item.stopId;
              const dayShort = found ? t(found.day.dateShort, lang) : `Day ${item.dayNumber}`;
              const isPlaceCrossed = Boolean(crossedStops[item.stopId]);

              return (
                <article
                  key={item.id}
                  className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] overflow-hidden flex flex-col group shadow-[0_4px_16px_rgba(29,26,23,0.04)] dark:shadow-none hover:border-[#1D3557]/35 dark:hover:border-[#88B4EB]/45 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onChangeLightboxItemId(item.id)}
                    className="relative aspect-[4/3] w-full bg-[#1B1714] overflow-hidden text-left cursor-pointer"
                  >
                    {item.mediaType === 'video' ? (
                      <>
                        <video
                          src={item.url}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <span className="w-12 h-12 rounded-full bg-[#C4452B]/95 text-white ring-2 ring-white/85 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </div>
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/65 text-[#FAF8F4] text-[10px] font-mono-num font-semibold inline-flex items-center gap-1">
                          <Film className="w-3 h-3" />
                          VIDEO
                        </span>
                      </>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.caption || placeTitle}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    )}
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                        <span className="font-mono-num font-semibold text-[#C4452B] dark:text-[#F07C62]">{dayShort}</span>
                        {isPlaceCrossed && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onJumpToStop(item.dayNumber, item.stopId)}
                        className="text-left font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] hover:text-[#1D3557] dark:hover:text-[#88B4EB] inline-flex items-start gap-1.5 cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 text-[#1D3557] dark:text-[#88B4EB] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{placeTitle}</span>
                      </button>

                      {item.caption && (
                        <p className="mt-1.5 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] line-clamp-2 leading-relaxed">
                          {item.caption}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-2 text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                      <span className="font-mono-num">
                        {new Date(item.createdAt).toLocaleDateString(
                          lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
                          {
                            day: 'numeric',
                            month: 'short',
                          },
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeLightboxItemId(item.id)}
                        className="font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                      >
                        {item.mediaType === 'video'
                          ? tr(lang, 'Watch & Details', 'જુઓ અને વિગતો', 'देखें और विवरण')
                          : tr(lang, 'Open & Edit', 'ખોલો અને એડિટ કરો', 'खोलें व संपादित करें')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Photo & Video Lightbox */}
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
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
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

                    <input
                      type="text"
                      value={editCaption}
                      onChange={(e) => setEditCaption(e.target.value)}
                      maxLength={280}
                      placeholder={tr(lang, 'Caption…', 'કેપ્શન…', 'कैप्शन…')}
                      className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none"
                    />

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
    </section>
  );
}
