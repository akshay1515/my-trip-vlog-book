import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { SyncStatus } from '../application/tripStorageTypes';
import { useFirebaseAuth } from '../context/FirebaseContext';
import { tr } from '../data/tripData';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  tripFirestoreRepo,
} from '../infrastructure/firebase/tripFirestoreRepository';
import type { Lang } from '../types/trip';

interface CloudSyncModalProps {
  lang: Lang;
  isOpen: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncError?: string | null;
  onClearSyncError?: () => void;
  onExportBackup?: () => string;
  onImportBackup?: (jsonStr: string) => void;
  onClose: () => void;
  onRefreshSync: () => void;
}

export function CloudSyncModal({
  lang,
  isOpen,
  syncStatus,
  lastSyncedAt,
  syncError,
  onClearSyncError,
  onExportBackup,
  onImportBackup,
  onClose,
  onRefreshSync,
}: CloudSyncModalProps) {
  const {
    user,
    activeTripId,
    activeTripMeta,
    workspaceMeta,
    authError,
    signingIn,
    handleSignIn,
    handleSignOut,
  } = useFirebaseAuth();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSaved, setInviteSaved] = useState(false);
  const [savingMembers, setSavingMembers] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!isOpen) return null;

  const userEmail = (user?.email || '').toLowerCase();
  const canManageMembers =
    Boolean(user && activeTripId && workspaceMeta) &&
    (workspaceMeta?.ownerUid === user?.uid || userEmail === BOOTSTRAP_ADMIN_EMAIL);

  const memberEmails = workspaceMeta?.memberEmails ?? [];

  const handleAddFamilyMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTripId || !workspaceMeta) return;
    setInviteError(null);
    const cleaned = inviteEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleaned)) {
      setInviteError(
        tr(
          lang,
          'Please enter a valid Google email address.',
          'કૃપા કરીને માન્ય Google ઇમેઇલ લખો.',
          'कृपया एक मान्य Google ईमेल पता लिखें।',
        ),
      );
      return;
    }

    setSavingMembers(true);
    try {
      await tripFirestoreRepo.updateMemberEmails(activeTripId, [...memberEmails, cleaned]);
      setInviteEmail('');
      setInviteSaved(true);
      window.setTimeout(() => setInviteSaved(false), 2200);
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Could not update family access.');
    } finally {
      setSavingMembers(false);
    }
  };

  const handleRemoveMember = async (emailToRemove: string) => {
    if (!activeTripId || !workspaceMeta) return;
    if (emailToRemove === workspaceMeta.ownerEmail) return;
    setSavingMembers(true);
    try {
      await tripFirestoreRepo.updateMemberEmails(
        activeTripId,
        memberEmails.filter((e) => e !== emailToRemove),
      );
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Could not remove email.');
    } finally {
      setSavingMembers(false);
    }
  };

  const handleDownloadBackup = () => {
    if (!onExportBackup) return;
    try {
      const jsonStr = onExportBackup();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = (activeTripMeta?.id || 'trip').replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
      a.download = `${slug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupNotice({
        ok: true,
        msg: tr(
          lang,
          'Backup downloaded to your device.',
          'તમારા ફોનમાં બેકઅપ ફાઇલ ડાઉનલોડ થઈ ગઈ.',
          'आपके फ़ोन में बैकअप फ़ाइल डाउनलोड हो गई।',
        ),
      });
    } catch (err) {
      setBackupNotice({
        ok: false,
        msg: err instanceof Error ? err.message : 'Could not export backup.',
      });
    }
  };

  const handleRestoreFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackup) return;
    try {
      const text = await file.text();
      onImportBackup(text);
      setBackupNotice({
        ok: true,
        msg: tr(
          lang,
          'Backup restored. All notes, stops, expenses & photos are loaded.',
          'બેકઅપ રીસ્ટોર થઈ ગયો. બધી નોંધ, સ્થળો, ખર્ચ અને ફોટા લોડ થયા.',
          'बैकअप रीस्टोर हो गया। सभी नोट्स, पड़ाव, खर्च और फ़ोटो लोड हो गए।',
        ),
      });
    } catch (err) {
      setBackupNotice({
        ok: false,
        msg:
          err instanceof Error
            ? err.message
            : tr(
                lang,
                'Invalid backup file.',
                'અમાન્ય બેકઅપ ફાઇલ.',
                'अमान्य बैकअप फ़ाइल।',
              ),
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={tr(lang, 'Family Cloud Sync', 'ફેમિલી ક્લાઉડ સિંક', 'फ़ैमिली क्लाउड सिंक')}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#FAF8F4] dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white dark:bg-[#231F1B] px-5 sm:px-6 py-4 border-b border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF4FA] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#88B4EB] flex items-center justify-center shrink-0">
              {syncStatus === 'offline' ? (
                <CloudOff className="w-4 h-4 text-[#C97D20] dark:text-[#F4B972]" />
              ) : (
                <Cloud className="w-4 h-4" />
              )}
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                {tr(lang, 'Family Cloud & Offline Sync', 'ફેમિલી ક્લાઉડ અને ઓફલાઇન સિંક', 'फ़ैमिली क्लाउड व ऑफ़लाइन सिंक')}
              </h3>
              <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
                {activeTripMeta?.title} ·{' '}
                {tr(
                  lang,
                  'weak-signal safe · automatic offline cache',
                  'નબળા નેટવર્કમાં પણ ઓફલાઇન સુરક્ષિત',
                  'कमज़ोर नेटवर्क में भी ऑफ़लाइन सुरक्षित',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {syncError && (
            <div className="rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs text-[#A23620] dark:text-[#F39B87]">
              <div className="flex items-start gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed break-words">{syncError}</span>
              </div>
              {onClearSyncError && (
                <button
                  type="button"
                  onClick={onClearSyncError}
                  aria-label={tr(lang, 'Dismiss error', 'ચેતવણી બંધ કરો', 'चेतावनी बंद करें')}
                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {!user ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-white dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 space-y-2.5 text-sm text-[#3E3832] dark:text-[#D5CCC0]">
                <p className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(
                    lang,
                    'Keep checklist, stops, notes & photos backed up across every family phone',
                    'ચેકલિસ્ટ, સ્થળો, નોંધ અને ફોટા બધા ફોનમાં ક્લાઉડ પર સુરક્ષિત રાખો',
                    'चेकलिस्ट, पड़ाव, नोट्स और फ़ोटो परिवार के सभी फ़ोन में सिंक रखें',
                  )}
                </p>
                <p className="text-xs leading-relaxed text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Your data is currently saved on this device. Sign in with Google to sync automatically to Firebase Cloud with full offline persistence near White Rann and Dholavira.',
                    'હાલમાં તમારી માહિતી આ ફોનમાં સેવ છે. વ્હાઇટ રણ અને ધોળાવીરામાં ઓફલાઇન સપોર્ટ સાથે બધા ફોનમાં લાઇવ સિંક માટે Google થી સાઇન ઇન કરો.',
                    'अभी आपका डेटा इसी फ़ोन में सहेजा है। सफ़ेद रण और धोलावीरा में ऑफ़लाइन कैश के साथ सभी फ़ोन में सिंक के लिए Google से साइन इन करें।',
                  )}
                </p>
              </div>

              {authError && (
                <div className="rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-3.5 py-2.5 text-xs text-[#A23620] dark:text-[#F39B87]">
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleSignIn()}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {signingIn
                    ? tr(lang, 'Signing in…', 'સાઇન ઇન થઈ રહ્યું છે…', 'साइन इन हो रहा है…')
                    : tr(lang, 'Sign in with Google', 'Google થી સાઇન ઇન કરો', 'Google से साइन इन करें')}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Signed-in User Status Card */}
              <div className="rounded-xl bg-white dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Family member'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-[#E4DBCB] dark:border-[#3A332B] shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#1D3557] text-white flex items-center justify-center text-sm font-semibold shrink-0">
                      {(user.displayName || user.email || 'K')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                      {user.displayName || user.email}
                    </p>
                    <p className="text-xs text-[#665E54] dark:text-[#A89E90] truncate">{user.email}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Sign out', 'લૉગ આઉટ', 'साइन आउट')}</span>
                </button>
              </div>

              {/* Sync Health & Workspace Info */}
              <div
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  syncError
                    ? 'bg-[#FDF4E7] dark:bg-[#2B2114] border-[#E8CFA6] dark:border-[#523D1E]'
                    : 'bg-[#F3F8F5] dark:bg-[#162921] border-[#CBE0D4] dark:border-[#29493B]'
                }`}
              >
                <div className="space-y-1">
                  <p
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      syncError
                        ? 'text-[#A86214] dark:text-[#F4B972]'
                        : 'text-[#2E634D] dark:text-[#6EC29E]'
                    }`}
                  >
                    {syncError ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>
                      {syncError
                        ? tr(lang, 'Saved locally · cloud sync needs attention', 'ફોનમાં સેવ છે · ક્લાઉડ સિંક તપાસો', 'फ़ोन में सहेजा · क्लाउड सिंक जाँचें')
                        : syncStatus === 'synced'
                          ? tr(lang, 'Cloud Sync & Offline Cache Active', 'ક્લાઉડ અને ઓફલાઇન સિંક ચાલુ', 'क्लाउड व ऑफ़लाइन सिंक सक्रिय')
                          : syncStatus === 'syncing'
                            ? tr(lang, 'Syncing updates…', 'અપડેટ સિંક થાય છે…', 'अपडेट सिंक हो रहे हैं…')
                            : tr(lang, 'Offline Mode (queued for sync)', 'ઓફલાઇન મોડ (નેટવર્ક આવ્યે સિંક થશે)', 'ऑफ़लाइन मोड (नेटवर्क आने पर सिंक होगा)')}
                    </span>
                  </p>
                  <p className="text-[11px] font-mono-num text-[#5E564C] dark:text-[#B5AA9B]">
                    {workspaceMeta?.isSharedFamilyTrip
                      ? tr(lang, 'Workspace: Shared Family Trip', 'વર્કસ્પેસ: શેર્ડ ફેમિલી ટ્રિપ', 'वर्कस्पेस: साझा फ़ैमिली ट्रिप')
                      : tr(lang, 'Workspace: Personal Cloud Copy', 'વર્કસ્પેસ: પર્સનલ ક્લાઉડ કોપી', 'वर्कस्पेस: पर्सनल क्लाउड कॉपी')}
                    {lastSyncedAt
                      ? ` · ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onRefreshSync}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-[#1B1815] border border-[#CBE0D4] dark:border-[#29493B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Refresh', 'તાજું કરો', 'रिफ़्रेश')}</span>
                </button>
              </div>

              {/* Family Member Invite Management */}
              {canManageMembers && (
                <div className="rounded-xl bg-white dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                    <Users className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
                    <span>
                      {tr(
                        lang,
                        'Family Google Emails with Shared Access',
                        'આ ટ્રિપ સાથે જોડાયેલ પરિવારના Google ઇમેઇલ',
                        'इस ट्रिप से जुड़े परिवार के Google ईमेल',
                      )}
                    </span>
                  </div>

                  <form onSubmit={(e) => void handleAddFamilyMember(e)} className="flex gap-2">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="family.member@gmail.com"
                      className="flex-1 min-h-[44px] rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#1B1815] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                    <button
                      type="submit"
                      disabled={savingMembers || !inviteEmail.trim()}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {inviteSaved ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{inviteSaved ? tr(lang, 'Added', 'ઉમેર્યું', 'जोड़ा गया') : tr(lang, 'Invite', 'ઉમેરો', 'जोड़ें')}</span>
                    </button>
                  </form>

                  {inviteError && (
                    <p className="text-xs text-[#C4452B] dark:text-[#F07C62]">{inviteError}</p>
                  )}

                  <ul className="divide-y divide-[#EFE8DA] dark:divide-[#302A24] text-xs">
                    {memberEmails.map((email) => (
                      <li key={email} className="py-2 flex items-center justify-between gap-2">
                        <span className="text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                          {email}
                          {email === workspaceMeta?.ownerEmail && (
                            <span className="ml-2 text-[11px] font-medium text-[#2E634D] dark:text-[#6EC29E]">
                              ({tr(lang, 'Organizer', 'આયોજક', 'आयोजक')})
                            </span>
                          )}
                        </span>
                        {email !== workspaceMeta?.ownerEmail && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveMember(email)}
                            aria-label={tr(lang, 'Remove email', 'ઇમેઇલ હટાવો', 'ईमेल हटाएँ')}
                            className="p-1.5 rounded-md text-[#847A6D] hover:text-[#C4452B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {(onExportBackup || onImportBackup) && (
            <div className="rounded-xl bg-white dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(lang, 'Backup & Restore (JSON File)', 'બેકઅપ અને રીસ્ટોર (JSON ફાઇલ)', 'बैकअप व रीस्टोर (JSON फ़ाइल)')}
                </p>
                <p className="text-[11px] text-[#665E54] dark:text-[#A89E90] mt-0.5 leading-relaxed">
                  {tr(
                    lang,
                    'Save a copy of all notes, expenses, custom stops, reviews & photos directly to your device, or restore an earlier backup.',
                    'બધી નોંધ, ખર્ચ, સ્થળો, રિવ્યૂ અને ફોટાની ફાઇલ ફોનમાં સેવ કરો અથવા જૂનો બેકઅપ રીસ્ટોર કરો.',
                    'सभी नोट्स, खर्च, पड़ाव, रिव्यू और फ़ोटो फ़ोन में सहेजें या पुराना बैकअप रीस्टोर करें।',
                  )}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {onExportBackup && (
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#1B1815] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Download Backup (.json)', 'બેકઅપ ડાઉનલોડ કરો', 'बैकअप डाउनलोड करें')}</span>
                  </button>
                )}

                {onImportBackup && (
                  <label className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#1B1815] text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Restore Backup', 'બેકઅપ રીસ્ટોર કરો', 'बैकअप रीस्टोर करें')}</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={(e) => void handleRestoreFile(e)}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {backupNotice && (
                <p
                  className={`text-xs ${
                    backupNotice.ok
                      ? 'text-[#2E634D] dark:text-[#6EC29E]'
                      : 'text-[#C4452B] dark:text-[#F07C62]'
                  }`}
                >
                  {backupNotice.msg}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
