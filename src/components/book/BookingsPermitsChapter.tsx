import {
  AlertCircle,
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  FileCheck2,
  Loader2,
  Paperclip,
  Phone,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  BookAttachment,
  BookPermitItem,
  BookStayItem,
  BookTransportItem,
  OrganizerTripBook,
} from '../../types/organizerBook';
import { readBookingAttachmentFile } from '../../utils/mediaCompression';

interface BookingsPermitsChapterProps {
  trip: OrganizerTripBook;
  onAddStay: (stay: Omit<BookStayItem, 'id'>) => void;
  onUpdateStay: (stayId: string, patch: Partial<BookStayItem>) => void;
  onToggleStayStatus: (stayId: string) => void;
  onDeleteStay: (stayId: string) => void;
  onAddTransport: (item: Omit<BookTransportItem, 'id'>) => void;
  onUpdateTransport: (id: string, patch: Partial<BookTransportItem>) => void;
  onDeleteTransport: (id: string) => void;
  onAddPermit: (permit: Omit<BookPermitItem, 'id'>) => void;
  onUpdatePermit: (permitId: string, patch: Partial<BookPermitItem>) => void;
  onCyclePermitStatus: (permitId: string) => void;
  onDeletePermit: (id: string) => void;
}

export function BookingsPermitsChapter({
  trip,
  onAddStay,
  onUpdateStay,
  onToggleStayStatus,
  onDeleteStay,
  onAddTransport,
  onUpdateTransport,
  onDeleteTransport,
  onAddPermit,
  onUpdatePermit,
  onCyclePermitStatus,
  onDeletePermit,
}: BookingsPermitsChapterProps) {
  const [stayFormOpen, setStayFormOpen] = useState(false);
  const [stayName, setStayName] = useState('');
  const [stayLocation, setStayLocation] = useState('');
  const [stayIn, setStayIn] = useState(trip.startDate);
  const [stayOut, setStayOut] = useState(trip.endDate);
  const [stayCode, setStayCode] = useState('');
  const [stayPhone, setStayPhone] = useState('');
  const [stayNotes, setStayNotes] = useState('');

  const [trFormOpen, setTrFormOpen] = useState(false);
  const [trVehicle, setTrVehicle] = useState('');
  const [trDriver, setTrDriver] = useState('');
  const [trPhone, setTrPhone] = useState('');
  const [trPickup, setTrPickup] = useState('');
  const [trNotes, setTrNotes] = useState('');

  const [permFormOpen, setPermFormOpen] = useState(false);
  const [permTitle, setPermTitle] = useState('');
  const [permAuth, setPermAuth] = useState('');
  const [permDate, setPermDate] = useState(trip.startDate);
  const [permDocs, setPermDocs] = useState('');
  const [permRef, setPermRef] = useState('');

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<{
    title: string;
    attachment: BookAttachment;
  } | null>(null);

  const handleAttachFile = async (
    key: string,
    ev: React.ChangeEvent<HTMLInputElement>,
    apply: (attachment: BookAttachment) => void,
  ) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    setAttachError(null);
    try {
      const attachment = await readBookingAttachmentFile(file);
      apply(attachment);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : 'Unable to attach file.');
    } finally {
      setUploadingKey(null);
      ev.target.value = '';
    }
  };

  const renderAttachmentBar = (
    itemKey: string,
    itemTitle: string,
    attachment: BookAttachment | undefined,
    onSave: (att: BookAttachment | undefined) => void,
  ) => {
    const busy = uploadingKey === itemKey;
    return (
      <div className="pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {attachment ? (
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 text-[#2D6A4F] dark:text-[#52B788] font-medium truncate max-w-[210px]">
              <Paperclip className="w-3 h-3 shrink-0" />
              <span className="truncate">{attachment.name}</span>
              <span className="font-mono-num text-[#7B8290]">({attachment.sizeKb} KB)</span>
            </span>
            <button
              type="button"
              onClick={() => setPreviewAttachment({ title: itemTitle, attachment })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-[#1E2430] dark:text-[#F2EFE9] hover:border-[#C2593F] cursor-pointer"
            >
              <Eye className="w-3 h-3 text-[#C2593F]" />
              View Pass
            </button>
            <button
              type="button"
              onClick={() => onSave(undefined)}
              className="text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
            >
              Remove
            </button>
          </div>
        ) : (
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-[#525B6B] dark:text-[#B7BCC6] hover:border-[#C2593F] cursor-pointer">
            {busy ? (
              <Loader2 className="w-3 h-3 animate-spin text-[#C2593F]" />
            ) : (
              <Paperclip className="w-3 h-3 text-[#C2593F]" />
            )}
            <span>{busy ? 'Compressing...' : 'Attach Voucher / PDF Pass'}</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => void handleAttachFile(itemKey, e, (att) => onSave(att))}
              className="sr-only"
            />
          </label>
        )}
      </div>
    );
  };

  const submitStay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stayName.trim()) return;
    onAddStay({
      name: stayName.trim(),
      location: stayLocation.trim() || trip.region,
      checkIn: stayIn,
      checkOut: stayOut,
      confirmationCode: stayCode.trim() || 'PENDING',
      contactPhone: stayPhone.trim(),
      status: stayCode.trim() ? 'Confirmed' : 'Pending',
      notes: stayNotes.trim(),
    });
    setStayName('');
    setStayLocation('');
    setStayCode('');
    setStayPhone('');
    setStayNotes('');
    setStayFormOpen(false);
  };

  const submitTransport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trVehicle.trim()) return;
    onAddTransport({
      vehicleOrMode: trVehicle.trim(),
      driverOrOperator: trDriver.trim() || 'Self Drive / Crew',
      phone: trPhone.trim(),
      pickupDetails: trPickup.trim(),
      notes: trNotes.trim(),
    });
    setTrVehicle('');
    setTrDriver('');
    setTrPhone('');
    setTrPickup('');
    setTrNotes('');
    setTrFormOpen(false);
  };

  const submitPermit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permTitle.trim()) return;
    onAddPermit({
      title: permTitle.trim(),
      authorityOrLocation: permAuth.trim() || trip.region,
      permitDate: permDate || trip.startDate,
      status: 'Pending',
      requiredDocs: permDocs.trim() || 'Original Govt Photo ID',
      referenceNumber: permRef.trim() || 'Not issued yet',
      idReminderChecked: false,
    });
    setPermTitle('');
    setPermAuth('');
    setPermDocs('');
    setPermRef('');
    setPermFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {attachError && (
        <div className="rounded-xl bg-white dark:bg-[#1C1F24] border border-[#C2593F]/45 px-4 py-3 text-xs text-[#C2593F] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{attachError}</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachError(null)}
            className="p-1 text-[#7B8290] hover:text-[#1E2430] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Stays Section */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C2593F]">
              Chapter IV · Bookings &amp; Permits Vault
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2 mt-0.5">
              <BedDouble className="w-5 h-5 text-[#C2593F]" />
              Stays &amp; Resorts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setStayFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Stay
          </button>
        </div>

        {stayFormOpen && (
          <form
            onSubmit={submitStay}
            className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Hotel / Resort / Homestay name *"
                value={stayName}
                onChange={(e) => setStayName(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="Town / Address"
                value={stayLocation}
                onChange={(e) => setStayLocation(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                type="date"
                value={stayIn}
                onChange={(e) => setStayIn(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
              />
              <input
                type="date"
                value={stayOut}
                onChange={(e) => setStayOut(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
              />
              <input
                placeholder="Confirmation #"
                value={stayCode}
                onChange={(e) => setStayCode(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
              />
              <input
                placeholder="Front desk phone"
                value={stayPhone}
                onChange={(e) => setStayPhone(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
            </div>
            <input
              placeholder="Check-in notes or room preferences"
              value={stayNotes}
              onChange={(e) => setStayNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStayFormOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold cursor-pointer"
              >
                Save Stay
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {trip.stays.map((stay) => (
            <div
              key={stay.id}
              className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                    {stay.name}
                  </h3>
                  <div className="text-xs text-[#7B8290]">{stay.location}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleStayStatus(stay.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                      stay.status === 'Confirmed'
                        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] dark:text-[#52B788] border-[#2D6A4F]/30'
                        : 'bg-[#B4782B]/12 text-[#B4782B] border-[#B4782B]/30'
                    }`}
                  >
                    {stay.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteStay(stay.id)}
                    className="p-1 text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="text-xs font-mono-num text-[#525B6B] dark:text-[#B7BCC6] flex flex-wrap gap-3">
                <span>
                  {stay.checkIn} → {stay.checkOut}
                </span>
                <span>Ref: {stay.confirmationCode}</span>
              </div>

              {stay.contactPhone && (
                <div className="text-xs text-[#1E2430] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 font-mono-num">
                  <Phone className="w-3 h-3 text-[#C2593F]" />
                  {stay.contactPhone}
                </div>
              )}

              {stay.notes && (
                <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6]">{stay.notes}</p>
              )}

              {renderAttachmentBar(
                `stay-${stay.id}`,
                stay.name,
                stay.attachment,
                (attachment) => onUpdateStay(stay.id, { attachment }),
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Transport & Driver Section */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2">
            <Car className="w-5 h-5 text-[#C2593F]" />
            Transport (Flights / Trains / Cab Driver)
          </h3>
          <button
            type="button"
            onClick={() => setTrFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#C2593F]" />
            Add Transport
          </button>
        </div>

        {trFormOpen && (
          <form
            onSubmit={submitTransport}
            className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Vehicle / Train / Flight *"
                value={trVehicle}
                onChange={(e) => setTrVehicle(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="Driver / Operator name"
                value={trDriver}
                onChange={(e) => setTrDriver(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="Contact phone"
                value={trPhone}
                onChange={(e) => setTrPhone(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="Pickup location & time"
                value={trPickup}
                onChange={(e) => setTrPickup(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
            </div>
            <input
              placeholder="Fuel / luggage / route notes"
              value={trNotes}
              onChange={(e) => setTrNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTrFormOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold cursor-pointer"
              >
                Save Transport
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {trip.transports.map((tr) => (
            <div
              key={tr.id}
              className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-semibold text-sm text-[#1E2430] dark:text-[#F2EFE9]">
                    {tr.vehicleOrMode}
                  </div>
                  <div className="text-xs text-[#525B6B] dark:text-[#B7BCC6]">
                    {tr.driverOrOperator}
                    {tr.phone ? ` · ${tr.phone}` : ''}
                  </div>
                  {tr.pickupDetails && (
                    <div className="text-xs font-mono-num text-[#7B8290]">
                      Pickup: {tr.pickupDetails}
                    </div>
                  )}
                  {tr.notes && <p className="text-xs text-[#7B8290]">{tr.notes}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteTransport(tr.id)}
                  className="p-1.5 text-[#7B8290] hover:text-[#C2593F] self-start cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {renderAttachmentBar(
                `tr-${tr.id}`,
                tr.vehicleOrMode,
                tr.attachment,
                (attachment) => onUpdateTransport(tr.id, { attachment }),
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Entry Permits & Govt ID Tracker */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#C2593F]" />
              Entry Permits &amp; Govt ID Tracker
            </h3>
            <p className="text-xs text-[#7B8290] mt-0.5">
              Edit permit number, date, attach pass voucher, and verify your Government ID reminder.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPermFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#C2593F]" />
            Add Permit
          </button>
        </div>

        {permFormOpen && (
          <form
            onSubmit={submitPermit}
            className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Permit title (e.g. Rann Entry Permit) *"
                value={permTitle}
                onChange={(e) => setPermTitle(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="Checkpost / Authority"
                value={permAuth}
                onChange={(e) => setPermAuth(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                type="date"
                value={permDate}
                onChange={(e) => setPermDate(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
              />
              <input
                placeholder="Permit / Pass number"
                value={permRef}
                onChange={(e) => setPermRef(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
              />
            </div>
            <input
              placeholder="Required documents reminder"
              value={permDocs}
              onChange={(e) => setPermDocs(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPermFormOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold cursor-pointer"
              >
                Save Permit
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {trip.permits.map((perm) => (
            <div
              key={perm.id}
              className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                      {perm.title}
                    </span>
                    <span className="text-xs text-[#7B8290]">· {perm.authorityOrLocation}</span>
                  </div>
                  <div className="text-xs text-[#525B6B] dark:text-[#B7BCC6]">
                    {perm.requiredDocs}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCyclePermitStatus(perm.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                      perm.status === 'Ready'
                        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] dark:text-[#52B788] border-[#2D6A4F]/30'
                        : perm.status === 'Pending'
                          ? 'bg-[#B4782B]/12 text-[#B4782B] border-[#B4782B]/30'
                          : 'bg-white dark:bg-[#1C1F24] text-[#7B8290] border-[#E8E2D8] dark:border-[#2E343E]'
                    }`}
                  >
                    {perm.status === 'Ready' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {perm.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePermit(perm.id)}
                    className="p-1.5 text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Editable Permit Number, Permit Date & Original Govt ID Checklist Reminder */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E] items-center">
                <label className="flex items-center gap-2 text-xs">
                  <span className="text-[#7B8290] shrink-0">Permit #:</span>
                  <input
                    type="text"
                    value={perm.referenceNumber}
                    onChange={(e) =>
                      onUpdatePermit(perm.id, { referenceNumber: e.target.value })
                    }
                    className="w-full px-2.5 py-1 rounded bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] font-mono-num text-xs"
                  />
                </label>

                <label className="flex items-center gap-2 text-xs">
                  <Calendar className="w-3.5 h-3.5 text-[#C2593F] shrink-0" />
                  <input
                    type="date"
                    value={perm.permitDate}
                    onChange={(e) =>
                      onUpdatePermit(perm.id, { permitDate: e.target.value })
                    }
                    className="w-full px-2.5 py-1 rounded bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] font-mono-num text-xs"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    onUpdatePermit(perm.id, {
                      idReminderChecked: !perm.idReminderChecked,
                    })
                  }
                  className="inline-flex items-center gap-2 text-xs font-medium text-left cursor-pointer"
                >
                  {perm.idReminderChecked ? (
                    <CheckSquare className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-[#7B8290] shrink-0" />
                  )}
                  <span
                    className={
                      perm.idReminderChecked
                        ? 'text-[#2D6A4F] dark:text-[#52B788]'
                        : 'text-[#525B6B] dark:text-[#B7BCC6]'
                    }
                  >
                    Original Govt ID Packed
                  </span>
                </button>
              </div>

              {renderAttachmentBar(
                `perm-${perm.id}`,
                perm.title,
                perm.attachment,
                (attachment) => onUpdatePermit(perm.id, { attachment }),
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Inline Voucher / Pass Preview Modal (no window.open) */}
      {previewAttachment && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                  {previewAttachment.title}
                </div>
                <div className="text-[11px] text-[#7B8290] font-mono-num truncate">
                  {previewAttachment.attachment.name} · {previewAttachment.attachment.sizeKb} KB
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewAttachment.attachment.dataUrl}
                  download={previewAttachment.attachment.name}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E]"
                >
                  <Download className="w-3.5 h-3.5 text-[#C2593F]" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#7B8290] hover:text-[#1E2430] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#FAF7F2] dark:bg-[#141619] max-h-[75vh] overflow-auto flex items-center justify-center">
              {previewAttachment.attachment.mimeType === 'application/pdf' ? (
                <iframe
                  title={previewAttachment.attachment.name}
                  src={previewAttachment.attachment.dataUrl}
                  className="w-full h-[65vh] rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white"
                />
              ) : (
                <img
                  src={previewAttachment.attachment.dataUrl}
                  alt={previewAttachment.attachment.name}
                  className="max-w-full max-h-[68vh] rounded-lg object-contain border border-[#E8E2D8] dark:border-[#2E343E]"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
