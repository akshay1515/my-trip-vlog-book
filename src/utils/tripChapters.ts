import type { TripMeta, UpcomingTripPost } from '../types/trip';

export function partitionTripsForBook(trips: TripMeta[]): {
  completedTrips: TripMeta[];
  loadingTrips: TripMeta[];
  orderedTrips: TripMeta[];
  chapterNumberByTripId: Record<string, number>;
} {
  const byDateAsc = (a: TripMeta, b: TripMeta) => {
    const da = a.startDate || a.updatedAt || '';
    const db = b.startDate || b.updatedAt || '';
    return da.localeCompare(db);
  };

  const completedTrips = trips
    .filter((t) => t.status === 'completed')
    .slice()
    .sort(byDateAsc);

  const activeTrips = trips
    .filter((t) => t.status === 'active')
    .slice()
    .sort(byDateAsc);

  const planningTrips = trips
    .filter((t) => t.status === 'planning')
    .slice()
    .sort(byDateAsc);

  const loadingTrips = [...activeTrips, ...planningTrips];
  const orderedTrips = [...completedTrips, ...loadingTrips];

  const chapterNumberByTripId: Record<string, number> = {};
  orderedTrips.forEach((trip, idx) => {
    chapterNumberByTripId[trip.id] = idx + 1;
  });

  return {
    completedTrips,
    loadingTrips,
    orderedTrips,
    chapterNumberByTripId,
  };
}

export function formatChapterIndex(chapterNumber: number): string {
  return String(Math.max(1, chapterNumber)).padStart(2, '0');
}

export function filterStandaloneUpcomingPosts(
  posts: UpcomingTripPost[],
  existingTrips: TripMeta[],
): UpcomingTripPost[] {
  const existingIds = new Set(existingTrips.map((t) => t.id));
  return posts.filter((post) => !post.linkedTripId || !existingIds.has(post.linkedTripId));
}

export function getDaysCountdownLabel(startDate?: string): string | null {
  if (!startDate) return null;
  const parsed = new Date(`${startDate}T09:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  const diffDays = Math.ceil((parsed.getTime() - now.getTime()) / 86400000);
  if (diffDays > 1) return `T-${diffDays} days`;
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === 0) return 'Starts today';
  return null;
}
