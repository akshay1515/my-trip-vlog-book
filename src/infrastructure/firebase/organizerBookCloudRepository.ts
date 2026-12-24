import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import type { OrganizerTripBook } from '../../types/organizerBook';

export interface CloudOrganizerBookRecord {
  id: string;
  title: string;
  region: string;
  startDate: string;
  endDate: string;
  status: 'planning' | 'active' | 'completed';
  shareToken?: string;
  ownerUid: string;
  ownerEmail: string;
  memberUids: string[];
  memberEmails: string[];
  bookData: OrganizerTripBook;
  createdAt: string;
  updatedAt: string;
}

export interface SharedBookSnapshotRecord {
  shareToken: string;
  bookId: string;
  ownerUid: string;
  sharedByName: string;
  title: string;
  region: string;
  bookData: OrganizerTripBook;
  updatedAt: string;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        clean[key] = stripUndefinedDeep(val);
      }
    }
    return clean as T;
  }
  return value;
}

function sanitizeBookId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length >= 2 ? cleaned : `book_${Date.now()}`;
}

export function generateShareToken(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = 'trip_';
  for (let i = 0; i < bytes.length; i++) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return token;
}

function buildSanitizedPublicBook(book: OrganizerTripBook, sharedByName: string): OrganizerTripBook {
  return stripUndefinedDeep({
    ...book,
    sharedFromName: sharedByName,
    ownerUid: undefined,
    stays: book.stays.map((s) => ({
      ...s,
      contactPhone: '',
      confirmationCode: s.confirmationCode ? 'CONFIRMED' : '',
      attachment: undefined,
    })),
    transports: book.transports.map((t) => ({
      ...t,
      phone: '',
      attachment: undefined,
    })),
    permits: book.permits.map((p) => ({
      ...p,
      referenceNumber: p.referenceNumber && p.referenceNumber !== 'Not issued yet' ? 'ON FILE' : p.referenceNumber,
      attachment: undefined,
    })),
  });
}

export function subscribeUserOrganizerBooks(
  user: User,
  callbacks: {
    onData: (books: CloudOrganizerBookRecord[]) => void;
    onError?: (err: unknown) => void;
  },
): Unsubscribe {
  const path = 'organizerBooks';
  const q = query(
    collection(db, path),
    where('memberUids', 'array-contains', user.uid),
    limit(30),
  );

  return onSnapshot(
    q,
    (snap) => {
      const records: CloudOrganizerBookRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data() as CloudOrganizerBookRecord;
        return d;
      });
      callbacks.onData(records);
    },
    (error) => {
      callbacks.onError?.(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error surfaced via onError callback
      }
    },
  );
}

export async function saveOrganizerBookToCloud(
  user: User,
  book: OrganizerTripBook,
  status: 'planning' | 'active' | 'completed',
): Promise<void> {
  const bookId = sanitizeBookId(book.id);
  const path = `organizerBooks/${bookId}`;
  const ref = doc(db, 'organizerBooks', bookId);
  const nowIso = new Date().toISOString();
  const cleanBook = stripUndefinedDeep({
    ...book,
    id: bookId,
    status,
    ownerUid: book.ownerUid || user.uid,
    updatedAt: book.updatedAt || nowIso,
  });

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const email = (user.email || 'traveler@example.com').toLowerCase();
      const payload: CloudOrganizerBookRecord = stripUndefinedDeep({
        id: bookId,
        title: cleanBook.title.slice(0, 160) || 'Untitled Trip Book',
        region: (cleanBook.region || '').slice(0, 140),
        startDate: (cleanBook.startDate || '').slice(0, 40),
        endDate: (cleanBook.endDate || '').slice(0, 40),
        status,
        ...(cleanBook.shareToken ? { shareToken: cleanBook.shareToken } : {}),
        ownerUid: user.uid,
        ownerEmail: email,
        memberUids: [user.uid],
        memberEmails: [email],
        bookData: cleanBook,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      await setDoc(ref, payload);
      return;
    }

    const patch: Partial<CloudOrganizerBookRecord> = stripUndefinedDeep({
      title: cleanBook.title.slice(0, 160) || 'Untitled Trip Book',
      region: (cleanBook.region || '').slice(0, 140),
      startDate: (cleanBook.startDate || '').slice(0, 40),
      endDate: (cleanBook.endDate || '').slice(0, 40),
      status,
      ...(cleanBook.shareToken ? { shareToken: cleanBook.shareToken } : {}),
      bookData: cleanBook,
      updatedAt: nowIso,
    });
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOrganizerBookFromCloud(bookIdRaw: string): Promise<void> {
  const bookId = sanitizeBookId(bookIdRaw);
  const path = `organizerBooks/${bookId}`;
  try {
    await deleteDoc(doc(db, 'organizerBooks', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishSharedOrganizerBook(
  user: User,
  book: OrganizerTripBook,
  status: 'planning' | 'active' | 'completed',
): Promise<{ shareToken: string; shareUrl: string }> {
  const token =
    book.shareToken && /^[a-zA-Z0-9_-]{16,128}$/.test(book.shareToken)
      ? book.shareToken
      : generateShareToken();
  const sharedByName = (user.displayName || user.email?.split('@')[0] || 'Traveler').slice(0, 80);
  const bookId = sanitizeBookId(book.id);
  const nowIso = new Date().toISOString();
  const updatedBook: OrganizerTripBook = {
    ...book,
    id: bookId,
    shareToken: token,
    status,
    ownerUid: book.ownerUid || user.uid,
    updatedAt: nowIso,
  };

  await saveOrganizerBookToCloud(user, updatedBook, status);

  const snapshotPayload: SharedBookSnapshotRecord = stripUndefinedDeep({
    shareToken: token,
    bookId,
    ownerUid: user.uid,
    sharedByName,
    title: updatedBook.title.slice(0, 160),
    region: (updatedBook.region || '').slice(0, 140),
    bookData: buildSanitizedPublicBook(updatedBook, sharedByName),
    updatedAt: nowIso,
  });

  const sharePath = `sharedBooks/${token}`;
  try {
    await setDoc(doc(db, 'sharedBooks', token), snapshotPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sharePath);
  }

  const shareUrl = `${window.location.origin}${window.location.pathname}?shareBook=${encodeURIComponent(token)}`;
  return { shareToken: token, shareUrl };
}

export async function fetchSharedBookByToken(
  token: string,
): Promise<SharedBookSnapshotRecord | null> {
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(token)) return null;
  const path = `sharedBooks/${token}`;
  try {
    const snap = await getDoc(doc(db, 'sharedBooks', token));
    if (!snap.exists()) return null;
    return snap.data() as SharedBookSnapshotRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
