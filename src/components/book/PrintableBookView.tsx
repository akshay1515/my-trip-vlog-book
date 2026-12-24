import type { BudgetCategoryKey, OrganizerTripBook } from '../../types/organizerBook';

const CATEGORIES: BudgetCategoryKey[] = [
  'Stay',
  'Transport',
  'Permits & Entry',
  'Food',
  'Handicraft Shopping',
];

export function PrintableBookView({ trip }: { trip: OrganizerTripBook }) {
  const totalSpent = trip.expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalPlanned = CATEGORIES.reduce((sum, c) => sum + (trip.plannedBudgets[c] || 0), 0);

  return (
    <div className="print-only-book max-w-4xl mx-auto p-6 space-y-8 text-[#1E2430]">
      {/* Editorial Travelogue Masthead */}
      <header className="border-b-2 border-[#C2593F] pb-5 space-y-3">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#C2593F] font-semibold">
          <span>Travelogue &amp; Organizer Edition</span>
          <span>{trip.region}</span>
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight">{trip.title}</h1>
        <p className="text-sm text-[#525B6B] leading-relaxed">{trip.subtitle}</p>
        <div className="pt-2 border-t border-[#E8E2D8] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7B8290]">Dates</div>
            <div className="font-mono-num font-semibold">
              {trip.startDate} → {trip.endDate}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7B8290]">Party</div>
            <div className="font-semibold">
              {trip.travelerCount} ({trip.travelerSummary})
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7B8290]">Route</div>
            <div className="font-semibold">
              {trip.sourcePin.label} → {trip.destinationPin.label}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7B8290]">Light Window</div>
            <div className="font-mono-num font-semibold">
              {trip.sunriseTime} / {trip.sunsetTime}
            </div>
          </div>
        </div>
        {trip.seasonNote && (
          <div className="text-xs text-[#525B6B] italic">{trip.seasonNote}</div>
        )}
      </header>

      {/* Route Waypoints */}
      <section className="print-avoid-break space-y-2.5">
        <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
          I · Route Waypoints
        </h2>
        <div className="text-xs space-y-1">
          <div>
            <strong>Source:</strong> {trip.sourcePin.label}{' '}
            <span className="font-mono-num text-[#7B8290]">
              ({trip.sourcePin.lat.toFixed(4)}, {trip.sourcePin.lng.toFixed(4)})
            </span>
          </div>
          {trip.intermediatePins.map((p, i) => (
            <div key={p.id}>
              <strong>Stop {i + 1}:</strong> {p.label}{' '}
              <span className="font-mono-num text-[#7B8290]">
                ({p.lat.toFixed(4)}, {p.lng.toFixed(4)})
              </span>
            </div>
          ))}
          <div>
            <strong>Destination:</strong> {trip.destinationPin.label}{' '}
            <span className="font-mono-num text-[#7B8290]">
              ({trip.destinationPin.lat.toFixed(4)}, {trip.destinationPin.lng.toFixed(4)})
            </span>
          </div>
        </div>
      </section>

      {/* Day-by-Day Itinerary */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
          II · Day-by-Day Itinerary
        </h2>
        {trip.days.map((day) => (
          <div key={day.dayNumber} className="print-avoid-break space-y-2 pb-2">
            <h3 className="font-display text-base font-semibold text-[#C2593F]">
              Day {day.dayNumber} ({day.dateLabel}): {day.title}
            </h3>
            {day.summary && <p className="text-xs text-[#525B6B] italic">{day.summary}</p>}
            <div className="space-y-1.5 pl-3 border-l border-[#E8E2D8]">
              {day.stops.map((stop) => (
                <div key={stop.id} className="text-xs">
                  <div className="font-semibold">
                    <span className="font-mono-num">{stop.timeSlot}</span> · {stop.title} (
                    {stop.locationTag}, {stop.duration}) — [{stop.status}]
                    {trip.budgetTrackingEnabled && stop.estimatedCost > 0
                      ? ` · Est. ₹${stop.estimatedCost.toLocaleString('en-IN')}`
                      : ''}
                  </div>
                  {stop.notes && <div className="text-[#525B6B]">{stop.notes}</div>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Bookings & Permits */}
      <section className="print-avoid-break space-y-3">
        <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
          III · Stays, Transport &amp; Permits
        </h2>
        <div className="grid grid-cols-2 gap-5 text-xs">
          <div className="space-y-1.5">
            <h3 className="font-semibold uppercase tracking-wider text-[11px] text-[#C2593F]">
              Stays
            </h3>
            {trip.stays.map((s) => (
              <div key={s.id} className="pb-1.5 border-b border-[#E8E2D8]/60">
                <div>
                  <strong>{s.name}</strong> ({s.location}) [{s.status}]
                </div>
                <div className="font-mono-num text-[#525B6B]">
                  {s.checkIn} → {s.checkOut} · Ref: {s.confirmationCode}
                  {s.attachment ? ` · [Pass: ${s.attachment.name}]` : ''}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold uppercase tracking-wider text-[11px] text-[#C2593F]">
              Permits &amp; Transport
            </h3>
            {trip.permits.map((p) => (
              <div key={p.id} className="pb-1.5 border-b border-[#E8E2D8]/60">
                <div>
                  <strong>{p.title}</strong> [{p.status}]
                </div>
                <div className="font-mono-num text-[#525B6B]">
                  Date: {p.permitDate} · Ref: {p.referenceNumber}
                  {p.attachment ? ` · [Pass: ${p.attachment.name}]` : ''}
                </div>
              </div>
            ))}
            {trip.transports.map((t) => (
              <div key={t.id} className="pb-1.5 border-b border-[#E8E2D8]/60">
                <div>
                  <strong>{t.vehicleOrMode}</strong> · {t.driverOrOperator}
                </div>
                <div className="text-[#525B6B]">
                  {t.phone ? `${t.phone} · ` : ''}
                  {t.pickupDetails}
                  {t.attachment ? ` · [Pass: ${t.attachment.name}]` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Optional Budget */}
      {trip.budgetTrackingEnabled && (
        <section className="print-avoid-break space-y-2">
          <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
            IV · Budget &amp; Expense Summary
          </h2>
          <div className="text-xs grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => {
              const spent = trip.expenses
                .filter((e) => e.category === cat)
                .reduce((s, e) => s + e.amount, 0);
              return (
                <div key={cat}>
                  <strong>{cat}:</strong> Spent ₹{spent.toLocaleString('en-IN')} / Planned ₹
                  {(trip.plannedBudgets[cat] || 0).toLocaleString('en-IN')}
                </div>
              );
            })}
          </div>
          <div className="text-xs font-semibold pt-1 font-mono-num">
            Total Recorded Spend: ₹{totalSpent.toLocaleString('en-IN')} / Planned ₹
            {totalPlanned.toLocaleString('en-IN')} (₹
            {Math.round(totalSpent / Math.max(1, trip.travelerCount)).toLocaleString('en-IN')} per
            person)
          </div>
        </section>
      )}

      {/* Packing Checklist */}
      <section className="print-avoid-break space-y-2">
        <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
          V · Packing Checklist
        </h2>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          {trip.packingList.map((p) => (
            <div key={p.id}>
              {p.packed ? '[x]' : '[ ]'} <strong>{p.label}</strong>{' '}
              <span className="text-[#7B8290]">({p.group})</span>
            </div>
          ))}
        </div>
      </section>

      {/* Food & Souvenirs */}
      {(trip.foodSpots.length > 0 || trip.shoppingList.length > 0) && (
        <section className="print-avoid-break space-y-3">
          <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
            VI · Regional Kitchens &amp; Crafts
          </h2>
          <div className="grid grid-cols-2 gap-5 text-xs">
            <div className="space-y-1">
              <h3 className="font-semibold text-[#C2593F]">Must-Try Food Spots</h3>
              {trip.foodSpots.map((f) => (
                <div key={f.id}>
                  {f.tried ? '[x]' : '[ ]'} <strong>{f.name}</strong> ({f.town}) — {f.mustTryDish}
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-[#C2593F]">Handicrafts &amp; Shopping</h3>
              {trip.shoppingList.map((s) => (
                <div key={s.id}>
                  {s.bought ? '[x]' : '[ ]'} <strong>{s.item}</strong> ({s.villageOrMarket}) · For{' '}
                  {s.forWhom}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Daily Travelogue Journal Entries & Compressed Photos */}
      {trip.journalEntries.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold border-b border-[#E8E2D8] pb-1">
            VII · Field Journal &amp; Travelogue Snapshots
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {trip.journalEntries.map((entry) => (
              <article
                key={entry.id}
                className="print-avoid-break border border-[#E8E2D8] rounded-lg p-3 space-y-2"
              >
                <div>
                  <div className="text-[10px] font-mono-num font-semibold text-[#C2593F]">
                    {entry.dateLabel}
                  </div>
                  <h3 className="font-display text-base font-semibold">{entry.headline}</h3>
                </div>
                {entry.photoDataUrl && (
                  <div className="rounded overflow-hidden border border-[#E8E2D8]">
                    <img
                      src={entry.photoDataUrl}
                      alt={entry.photoCaption || entry.headline}
                      className="w-full h-36 object-cover"
                    />
                    {entry.photoCaption && (
                      <div className="px-2 py-1 text-[10px] text-[#7B8290] bg-[#FAF7F2]">
                        {entry.photoCaption}
                      </div>
                    )}
                  </div>
                )}
                <p className="text-xs text-[#525B6B] leading-relaxed">{entry.reflection}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
