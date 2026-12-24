import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  Check,
  Compass,
  Globe2,
  Loader2,
  Lock,
  MapPin,
  Plus,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { tr } from '../data/tripData';
import type { CreateTripInput, CreateUpcomingPostInput } from '../context/FirebaseContext';
import { tripFirestoreRepo } from '../infrastructure/firebase/tripFirestoreRepository';
import type {
  Lang,
  TripMeta,
  UpcomingPostRsvp,
  UpcomingPostVisibility,
  UpcomingRsvpStatus,
  UpcomingTripPost,
} from '../types/trip';

interface UpcomingTripsSectionProps {
  lang: Lang;
  currentUid: string;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  upcomingPosts: UpcomingTripPost[];
  myUpcomingRsvps: Record<string, UpcomingPostRsvp>;
  initialDraftFromActiveTrip?: boolean;
  onClearInitialDraftFlag?: () => void;
  onCreatePost: (input: CreateUpcomingPostInput) => Promise<UpcomingTripPost>;
  onDeletePost: (postId: string) => Promise<void>;
  onRsvpPost: (postId: string, status: UpcomingRsvpStatus, note?: string) => Promise<void>;
  onImportToWorkspace: (input: CreateTripInput) => Promise<void>;
  isSignedIn: boolean;
}

type FeedFilter = 'all' | 'mine' | 'rsvped';

export function UpcomingTripsSection({
  lang,
  currentUid,
  availableTrips,
  activeTripMeta,
  upcomingPosts,
  myUpcomingRsvps,
  initialDraftFromActiveTrip = false,
  onClearInitialDraftFlag,
  onCreatePost,
  onDeletePost,
  onRsvpPost,
  onImportToWorkspace,
  isSignedIn,
}: UpcomingTripsSectionProps) {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [composerOpen, setComposerOpen] = useState(initialDraftFromActiveTrip);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [origin, setOrigin] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [durationDays, setDurationDays] = useState(4);
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [summary, setSummary] = useState('');
  const [openToJoin, setOpenToJoin] = useState(true);
  const [visibility, setVisibility] = useState<UpcomingPostVisibility>('community');
  const [linkedTripId, setLinkedTripId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const [rsvpNoteByPost, setRsvpNoteByPost] = useState<Record<string, string>>({});
  const [expandedRsvpPostId, setExpandedRsvpPostId] = useState<string | null>(null);
  const [rsvpsByPostId, setRsvpsByPostId] = useState<Record<string, UpcomingPostRsvp[]>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);

  const prefillFromTrip = (trip: TripMeta) => {
    const start = trip.startDate ? new Date(`${trip.startDate}T09:00:00`) : null;
    const end = trip.endDate ? new Date(`${trip.endDate}T09:00:00`) : null;
    let days = 4;
    if (start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      days = Math.max(1, Math.min(30, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));
    }
    setTitle(trip.title);
    setDestination(trip.destination);
    setOrigin(trip.origin);
    setStartDate(trip.startDate || '');
    setEndDate(trip.endDate || '');
    setDurationDays(days);
    setSummary(
      `Planning a ${days}-day trip from ${trip.origin || 'home'} to ${trip.destination} (${trip.crewSummary}). Join or drop suggestions!`,
    );
    setLinkedTripId(trip.id);
    setComposerOpen(true);
  };

  useEffect(() => {
    if (initialDraftFromActiveTrip) {
      prefillFromTrip(activeTripMeta);
      onClearInitialDraftFlag?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDraftFromActiveTrip]);

  const filteredPosts = useMemo(() => {
    return upcomingPosts.filter((post) => {
      if (filter === 'mine') return post.authorUid === currentUid;
      if (filter === 'rsvped') {
        const my = myUpcomingRsvps[post.id];
        return Boolean(my && (my.status === 'going' || my.status === 'interested'));
      }
      return true;
    });
  }, [currentUid, filter, myUpcomingRsvps, upcomingPosts]);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !destination.trim() || !summary.trim()) return;
    setSubmitting(true);
    try {
      const highlights = highlightsText
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);

      await onCreatePost({
        title: title.trim(),
        destination: destination.trim(),
        origin: origin.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        durationDays,
        estimatedBudget: estimatedBudget.trim() || undefined,
        summary: summary.trim(),
        highlights,
        openToJoin,
        visibility,
        linkedTripId: linkedTripId || undefined,
      });

      setTitle('');
      setDestination('');
      setOrigin('');
      setStartDate('');
      setEndDate('');
      setEstimatedBudget('');
      setHighlightsText('');
      setSummary('');
      setLinkedTripId('');
      setComposerOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAttendees = async (postId: string) => {
    if (expandedRsvpPostId === postId) {
      setExpandedRsvpPostId(null);
      return;
    }
    setExpandedRsvpPostId(postId);
    if (isSignedIn) {
      try {
        const list = await tripFirestoreRepo.fetchUpcomingPostRsvps(postId);
        setRsvpsByPostId((prev) => ({ ...prev, [postId]: list }));
      } catch {
        // Ignore offline error
      }
    }
  };

  const handleShareWhatsApp = (post: UpcomingTripPost) => {
    const lines = [
      `*Upcoming Trip Plan: ${post.title}*`,
      `Destination: ${post.destination}${post.origin ? ` (from ${post.origin})` : ''}`,
      post.startDate ? `Dates: ${post.startDate}${post.endDate ? ` – ${post.endDate}` : ''} (${post.durationDays} days)` : `Duration: ${post.durationDays} days`,
      post.estimatedBudget ? `Est. Budget: ${post.estimatedBudget}` : '',
      '',
      post.summary,
      post.highlights.length > 0 ? `\nHighlights: ${post.highlights.join(' · ')}` : '',
      post.openToJoin ? '\nOpen to join — let me know if you are in!' : '',
    ].filter(Boolean);

    const text = lines.join('\n');
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
      setCopiedId(post.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    }
    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      // Clipboard already copied above
    }
  };

  const handleCloneToWorkspace = async (post: UpcomingTripPost) => {
    setImportingId(post.id);
    try {
      await onImportToWorkspace({
        title: post.title,
        destination: post.destination,
        origin: post.origin || 'Home Base',
        startDate: post.startDate || '',
        endDate: post.endDate || '',
        dayCount: post.durationDays,
        status: 'planning',
        preset: 'blank',
        crewSummary: 'Planned Group Trip',
      });
    } finally {
      setImportingId(null);
    }
  };

  return (
    <section
      id="upcoming-board"
      className="py-10 lg:py-14 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#12100E]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header + Primary Composer CTA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#C4452B] dark:text-[#F07C62] mb-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
              <span>{tr(lang, 'Chapters Loading · Upcoming Trips', 'ચેપ્ટર લોડિંગ · આગામી પ્રવાસો', 'चैप्टर लोडिंग · आगामी यात्राएँ')}</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'Every Upcoming Trip Is a New Chapter Loading',
                'દરેક આગામી પ્રવાસ એક નવું ચેપ્ટર લોડ થઈ રહ્યું છે',
                'हर आगामी यात्रा एक नया लोड होता अध्याय है',
              )}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Post destinations, target dates, and rough budgets for upcoming adventures—RSVP Going / Interested or open them straight into the trip planner.',
                'આગામી પ્રવાસની તારીખ અને અંદાજિત ખર્ચ પોસ્ટ કરો જેથી પરિવાર અને મિત્રો જોડાઈ શકે અથવા પ્લાનરમાં ખોલી શકે.',
                'आगामी गंतव्य, तिथियाँ और बजट पोस्ट करें ताकि परिवार या दोस्त RSVP कर सकें या सीधे प्लानर में खोल सकें।',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => prefillFromTrip(activeTripMeta)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-semibold text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tr(lang, 'Post Active Trip', 'ચાલુ પ્રવાસ પોસ્ટ કરો', 'वर्तमान यात्रा पोस्ट करें')}</span>
            </button>

            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C4452B] hover:bg-[#AA3720] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
            >
              {composerOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {composerOpen
                  ? tr(lang, 'Close Form', 'ફોર્મ બંધ કરો', 'फ़ॉर्म बंद करें')
                  : tr(lang, 'New Trip Post', 'નવી પોસ્ટ લખો', 'नई पोस्ट लिखें')}
              </span>
            </button>
          </div>
        </div>

        {/* Post Composer Drawer */}
        {composerOpen && (
          <form
            onSubmit={handleCreateSubmit}
            className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFE8DA] dark:border-[#302A24]">
              <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] inline-flex items-center gap-2">
                <Send className="w-4 h-4 text-[#C4452B]" />
                <span>{tr(lang, 'Share an Upcoming Trip Plan', 'આગામી પ્રવાસની પોસ્ટ બનાવો', 'आगामी यात्रा योजना साझा करें')}</span>
              </h3>
              {availableTrips.length > 0 && (
                <select
                  aria-label="Prefill from saved trip"
                  value={linkedTripId}
                  onChange={(e) => {
                    const found = availableTrips.find((t) => t.id === e.target.value);
                    if (found) prefillFromTrip(found);
                    else setLinkedTripId('');
                  }}
                  className="rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs text-[#1D1A17] dark:text-[#F4EFE6]"
                >
                  <option value="">{tr(lang, 'Auto-fill from a saved trip…', 'સાચવેલ પ્રવાસમાંથી ભરો…', 'सहेजी गई यात्रा से भरें…')}</option>
                  {availableTrips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Trip Headline', 'પ્રવાસનું શીર્ષક', 'यात्रा शीर्षक')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Spiti Valley Autumn Circuit · Oct 2026"
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Destination', 'મુખ્ય સ્થળ', 'गंतव्य')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Spiti & Kinnaur"
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Departing From (Optional)', 'ક્યાંથી નીકળશો', 'कहाँ से निकलेंगे')}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Chandigarh"
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Target Start Date', 'સંભવિત તારીખ', 'संभावित प्रारंभ तिथि')}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                    {tr(lang, 'Days', 'દિવસો', 'दिन')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                    className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm font-mono-num text-[#1D1A17] dark:text-[#F4EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                    {tr(lang, 'Est. Budget', 'અંદાજિત ખર્ચ', 'बजट')}
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={estimatedBudget}
                    onChange={(e) => setEstimatedBudget(e.target.value)}
                    placeholder="₹18k / person"
                    className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Key Stops / Highlights (comma separated)', 'મુખ્ય સ્થળો (અલ્પવિરામથી અલગ)', 'मुख्य आकर्षण (कॉमा से अलग)')}
                </label>
                <input
                  type="text"
                  maxLength={320}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Chitkul, Kalpa Apple Orchards, Kaza Monastery, Chandratal Lake"
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                  {tr(lang, 'Plan Summary & Group Note', 'યોજનાની વિગત અને નોંધ', 'योजना विवरण और नोट')}
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={900}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Share rough route pace, stay style, or who you are inviting to join..."
                  className="w-full rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#3F3A34] dark:text-[#D5CBBF]">
                  <input
                    type="checkbox"
                    checked={openToJoin}
                    onChange={(e) => setOpenToJoin(e.target.checked)}
                    className="rounded border-[#D8CDB9]"
                  />
                  <span>{tr(lang, 'Open for others to join', 'અન્ય લોકો જોડાઈ શકે તેવી છૂટ', 'अन्य लोगों के शामिल होने के लिए खुला')}</span>
                </label>

                <div className="inline-flex items-center rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] p-0.5 bg-[#FAF8F4] dark:bg-[#231F1B]">
                  <button
                    type="button"
                    onClick={() => setVisibility('community')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      visibility === 'community'
                        ? 'bg-[#1D3557] text-white'
                        : 'text-[#5E564C] dark:text-[#B5AA9B]'
                    }`}
                  >
                    <Globe2 className="w-3 h-3" />
                    <span>{tr(lang, 'Shared Board', 'બધા માટે', 'साझा बोर्ड')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      visibility === 'private'
                        ? 'bg-[#1D3557] text-white'
                        : 'text-[#5E564C] dark:text-[#B5AA9B]'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    <span>{tr(lang, 'Only Me', 'ફક્ત મારા માટે', 'केवल मेरे लिए')}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? '...' : tr(lang, 'Publish Upcoming Trip', 'પોસ્ટ પ્રકાશિત કરો', 'पोस्ट प्रकाशित करें')}</span>
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
            {(
              [
                ['all', tr(lang, 'All Upcoming', 'બધી પોસ્ટ', 'सभी आगामी')],
                ['mine', tr(lang, 'My Posts', 'મારી પોસ્ટ', 'मेरी पोस्ट')],
                ['rsvped', tr(lang, 'Going & Interested', 'રસ ધરાવતા', 'Going / Interested')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="text-xs font-mono-num text-[#6E655A] dark:text-[#9A9083]">
            {filteredPosts.length}{' '}
            {filteredPosts.length === 1
              ? tr(lang, 'upcoming plan', 'આગામી પ્લાન', 'आगामी योजना')
              : tr(lang, 'upcoming plans', 'આગામી પ્લાન', 'आगामी योजनाएँ')}
          </p>
        </div>

        {/* Feed Cards */}
        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] bg-white/70 dark:bg-[#1B1815]/70 p-8 sm:p-10 text-center space-y-3">
            <Compass className="w-8 h-8 mx-auto text-[#C4452B]" />
            <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'No upcoming trip posts yet',
                'હજુ સુધી કોઈ આગામી પ્રવાસ પોસ્ટ નથી',
                'अभी तक कोई आगामी यात्रा पोस्ट नहीं है',
              )}
            </h3>
            <p className="text-sm text-[#5E564C] dark:text-[#B5AA9B] max-w-md mx-auto">
              {tr(
                lang,
                'Post a future trip idea or publish your active trip workspace so friends and family can vote or join.',
                'તમારી આગામી ટ્રિપ વિશે પોસ્ટ મૂકો જેથી પરિવાર અને મિત્રો જોડાઈ શકે.',
                'अपने अगले ट्रिप की योजना पोस्ट करें ताकि परिवार या दोस्त RSVP कर सकें।',
              )}
            </p>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tr(lang, 'Create First Post', 'પ્રથમ પોસ્ટ બનાવો', 'पहली पोस्ट बनाएँ')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredPosts.map((post) => {
              const myRsvp = myUpcomingRsvps[post.id];
              const isOwner = post.authorUid === currentUid;
              const attendees = rsvpsByPostId[post.id] ?? [];
              const isExpanded = expandedRsvpPostId === post.id;

              return (
                <article
                  key={post.id}
                  className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3">
                    {/* Top Row: Author & Privacy */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#1D3557] text-[#FAF8F4] text-xs font-semibold flex items-center justify-center shrink-0">
                          {post.authorName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                            {post.authorName}
                          </p>
                          <p className="text-[11px] text-[#6E655A] dark:text-[#9A9083]">
                            {post.createdAt.slice(0, 10)} ·{' '}
                            {post.visibility === 'private'
                              ? tr(lang, 'Private Draft', 'ખાનગી', 'निजी')
                              : post.openToJoin
                                ? tr(lang, 'Open to Join', 'જોડાવા માટે ખુલ્લું', 'शामिल होने के लिए खुला')
                                : tr(lang, 'Trip Announcement', 'પ્રવાસ જાહેરાત', 'यात्रा घोषणा')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShareWhatsApp(post)}
                          title={tr(lang, 'Share on WhatsApp', 'WhatsApp પર શેર કરો', 'WhatsApp पर शेयर करें')}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] text-[11px] font-semibold text-[#2E634D] dark:text-[#8CD4B5] hover:bg-[#EEF5F1] dark:hover:bg-[#152820] cursor-pointer"
                        >
                          {copiedId === post.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                          <span>{tr(lang, 'Share', 'શેર', 'शेयर')}</span>
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onDeletePost(post.id)}
                            title={tr(lang, 'Delete post', 'પોસ્ટ કાઢી નાખો', 'पोस्ट हटाएँ')}
                            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#E8B7A9] dark:border-[#5B2E26] text-[#A23620] dark:text-[#F39B87] hover:bg-[#FDF3EF] dark:hover:bg-[#2E1814] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Chapter Loading Indicator */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num font-semibold text-[#C97D20] dark:text-[#F4B972]">
                        <span className="inline-flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 animate-spin motion-reduce:animate-none" />
                          <span>{tr(lang, 'Chapter Loading…', 'ચેપ્ટર લોડ થઈ રહ્યું છે…', 'अध्याय लोड हो रहा है…')}</span>
                        </span>
                        <span className="text-[#6E655A] dark:text-[#9A9083]">{post.durationDays}d</span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-1.5 w-full rounded-full bg-[#EFE8DA] dark:bg-[#2A241E] overflow-hidden relative"
                      >
                        <div className="h-full w-[32%] rounded-full bg-[#C97D20] dark:bg-[#F4B972]" />
                        <div className="chapter-loading-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 dark:via-white/20 to-transparent" />
                      </div>
                    </div>

                    {/* Title & Meta Line */}
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                        {post.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                          <MapPin className="w-3.5 h-3.5 text-[#C4452B]" />
                          {post.origin ? `${post.origin} → ${post.destination}` : post.destination}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <CalendarDays className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB]" />
                          {post.startDate
                            ? `${post.startDate} (${post.durationDays}d)`
                            : `${post.durationDays} days`}
                        </span>
                        {post.estimatedBudget && (
                          <span className="inline-flex items-center gap-1 font-mono-num text-[#2E634D] dark:text-[#8CD4B5]">
                            <Wallet className="w-3.5 h-3.5" />
                            {post.estimatedBudget}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Summary */}
                    <p className="text-sm text-[#3F3A34] dark:text-[#D5CBBF] leading-relaxed">
                      {post.summary}
                    </p>

                    {/* Highlights */}
                    {post.highlights.length > 0 && (
                      <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                        <strong className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                          {tr(lang, 'Route Stops:', 'મુખ્ય સ્થળો:', 'मुख्य स्टॉप:')}{' '}
                        </strong>
                        {post.highlights.join(' · ')}
                      </p>
                    )}
                  </div>

                  {/* RSVP + Track Footer */}
                  <div className="pt-3.5 border-t border-[#EFE8DA] dark:border-[#302A24] space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          ['going', tr(lang, 'Going', 'જઈ રહ્યો છું', 'जा रहा हूँ'), post.rsvpGoingCount ?? 0],
                          ['interested', tr(lang, 'Interested', 'રસ છે', 'रुचि है'), post.rsvpInterestedCount ?? 0],
                          ['maybe', tr(lang, 'Maybe', 'કદાચ', 'शायद'), null],
                        ] as const
                      ).map(([statusKey, label, count]) => {
                        const active = myRsvp?.status === statusKey;
                        return (
                          <button
                            key={statusKey}
                            type="button"
                            onClick={() =>
                              onRsvpPost(post.id, statusKey, rsvpNoteByPost[post.id])
                            }
                            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'border-[#2E634D] bg-[#2E634D] text-white'
                                : 'border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2924]'
                            }`}
                          >
                            <span>{label}</span>
                            {count !== null && (
                              <span className="font-mono-num text-[11px] opacity-85">({count})</span>
                            )}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => handleCloneToWorkspace(post)}
                        disabled={importingId === post.id}
                        className="ml-auto min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1D3557]/30 dark:border-[#3D649A] bg-[#EFF5FB] dark:bg-[#162334] text-xs font-semibold text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#E1ECF8] dark:hover:bg-[#1F314A] cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>
                          {importingId === post.id
                            ? '...'
                            : tr(lang, 'Plan / Track This', 'મારા પ્રવાસમાં ઉમેરો', 'मेरी यात्रा में जोड़ें')}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={rsvpNoteByPost[post.id] ?? myRsvp?.note ?? ''}
                        onChange={(e) =>
                          setRsvpNoteByPost((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder={tr(lang, 'Add optional note when voting…', 'ટૂંકી નોંધ ઉમેરો…', 'RSVP के साथ छोटा नोट जोड़ें…')}
                        className="flex-1 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs text-[#1D1A17] dark:text-[#F4EFE6]"
                      />
                      {isSignedIn && (
                        <button
                          type="button"
                          onClick={() => toggleAttendees(post.id)}
                          className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#F2ECE1] dark:hover:bg-[#231F1B] cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>{isExpanded ? 'Hide' : 'Responses'}</span>
                        </button>
                      )}
                    </div>

                    {isExpanded && attendees.length > 0 && (
                      <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EFE8DA] dark:border-[#302A24] p-3 space-y-1.5">
                        {attendees.map((att) => (
                          <div key={att.uid} className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                              {att.userName}
                              {att.note ? ` — "${att.note}"` : ''}
                            </span>
                            <span className="uppercase text-[10px] font-mono-num font-semibold text-[#2E634D] dark:text-[#8CD4B5]">
                              {att.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
