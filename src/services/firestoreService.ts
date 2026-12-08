import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_AVAILABILITY, DEFAULT_REVIEWS, DEFAULT_SITE_CONTENT } from '../data/defaults';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AdminUserRecord,
  AvailabilityDay,
  AvailabilityStatus,
  BookingRecord,
  BookingStatus,
  GuestReview,
  PaymentMethod,
  SiteContent,
} from '../types';
import { getNightsInRange } from '../utils/datePricing';

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) || `id_${Date.now()}`;
}

export function subscribeSiteContent(
  onData: (content: SiteContent, hasRemoteDoc: boolean) => void
): () => void {
  const ref = doc(db, 'siteContent', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SITE_CONTENT, false);
        return;
      }
      const d = snap.data();
      onData(
        {
          ...DEFAULT_SITE_CONTENT,
          ...d,
          facilities: Array.isArray(d.facilities) ? d.facilities : DEFAULT_SITE_CONTENT.facilities,
          extras: Array.isArray(d.extras) ? d.extras : DEFAULT_SITE_CONTENT.extras,
          attractions: Array.isArray(d.attractions) ? d.attractions : DEFAULT_SITE_CONTENT.attractions,
          faqs: Array.isArray(d.faqs) ? d.faqs : DEFAULT_SITE_CONTENT.faqs,
        } as SiteContent,
        true
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'siteContent/main');
    }
  );
}

export function subscribeAvailability(
  onData: (map: Record<string, AvailabilityDay>, hasRemoteDocs: boolean) => void
): () => void {
  const q = query(collection(db, 'availability'), limit(180));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData({ ...DEFAULT_AVAILABILITY }, false);
        return;
      }
      const map: Record<string, AvailabilityDay> = {};
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (typeof data.date === 'string') {
          map[data.date] = {
            date: data.date,
            status: data.status as AvailabilityStatus,
            customPrice: typeof data.customPrice === 'number' ? data.customPrice : undefined,
            label: typeof data.label === 'string' ? data.label : undefined,
            bookingId: typeof data.bookingId === 'string' ? data.bookingId : undefined,
          };
        }
      });
      onData(map, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'availability');
    }
  );
}

export function subscribePublicReviews(
  onData: (reviews: GuestReview[], hasRemoteDocs: boolean) => void
): () => void {
  const q = query(
    collection(db, 'reviews'),
    where('approved', '==', true),
    limit(24)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(DEFAULT_REVIEWS, false);
        return;
      }
      const list: GuestReview[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          authorName: String(d.authorName || ''),
          stayDateLabel: String(d.stayDateLabel || ''),
          rating: Number(d.rating || 5),
          quote: String(d.quote || ''),
          highlight: String(d.highlight || ''),
          approved: Boolean(d.approved),
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  );
}

export function subscribeAllReviewsAdmin(
  isAuthorized: boolean,
  onData: (reviews: GuestReview[]) => void
): () => void {
  if (!isAuthorized) return () => {};
  const q = query(collection(db, 'reviews'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list: GuestReview[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          authorName: String(d.authorName || ''),
          stayDateLabel: String(d.stayDateLabel || ''),
          rating: Number(d.rating || 5),
          quote: String(d.quote || ''),
          highlight: String(d.highlight || ''),
          approved: Boolean(d.approved),
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  );
}

export function subscribeBookingsAdmin(
  isAuthorized: boolean,
  onData: (bookings: BookingRecord[]) => void
): () => void {
  if (!isAuthorized) return () => {};
  const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: BookingRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          bookingCode: String(d.bookingCode || ''),
          guestName: String(d.guestName || ''),
          guestPhone: String(d.guestPhone || ''),
          guestEmail: String(d.guestEmail || ''),
          guestNotes: String(d.guestNotes || ''),
          checkIn: String(d.checkIn || ''),
          checkOut: String(d.checkOut || ''),
          nights: Number(d.nights || 1),
          selectedExtras: Array.isArray(d.selectedExtras) ? d.selectedExtras.map(String) : [],
          paymentMethod: (d.paymentMethod || 'credit_card') as PaymentMethod,
          cardLast4: String(d.cardLast4 || ''),
          totalPrice: Number(d.totalPrice || 0),
          status: (d.status || 'pending') as BookingStatus,
          ownerNotes: String(d.ownerNotes || ''),
          createdAtMs: tsToMs(d.createdAt),
          updatedAtMs: tsToMs(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bookings');
    }
  );
}

export function subscribeAdmins(
  isAuthorized: boolean,
  onData: (admins: AdminUserRecord[]) => void
): () => void {
  if (!isAuthorized) return () => {};
  const q = query(collection(db, 'admins'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list: AdminUserRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          email: String(d.email || ''),
          displayName: String(d.displayName || ''),
          addedBy: String(d.addedBy || ''),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'admins');
    }
  );
}

export async function checkIsUserAdminDoc(uid: string): Promise<boolean> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'admins', safeUid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function createGuestBooking(input: {
  bookingCode: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  guestNotes: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  selectedExtras: string[];
  paymentMethod: PaymentMethod;
  cardLast4: string;
  totalPrice: number;
  status?: BookingStatus;
  ownerNotes?: string;
}): Promise<string> {
  const id = sanitizeId(`bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `bookings/${id}`;
  try {
    await setDoc(doc(db, 'bookings', id), {
      bookingCode: input.bookingCode.slice(0, 24),
      guestName: input.guestName.trim().slice(0, 80),
      guestPhone: input.guestPhone.trim().slice(0, 24),
      guestEmail: input.guestEmail.trim().slice(0, 120),
      guestNotes: input.guestNotes.trim().slice(0, 600),
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: Math.max(1, Math.min(30, Math.round(input.nights))),
      selectedExtras: input.selectedExtras.slice(0, 10).map((s) => String(s).slice(0, 80)),
      paymentMethod: input.paymentMethod,
      cardLast4: input.cardLast4.replace(/\D/g, '').slice(-4),
      totalPrice: Math.max(100, Math.min(50000, Math.round(input.totalPrice))),
      status: input.status || 'pending',
      ownerNotes: (input.ownerNotes || '').trim().slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookingStatusAndAvailability(
  booking: BookingRecord,
  newStatus: BookingStatus,
  ownerNotes: string
): Promise<void> {
  const path = `bookings/${booking.id}`;
  try {
    const batch = writeBatch(db);
    const bookingRef = doc(db, 'bookings', booking.id);
    batch.update(bookingRef, {
      status: newStatus,
      ownerNotes: ownerNotes.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });

    const nights = getNightsInRange(booking.checkIn, booking.checkOut);
    if (newStatus === 'confirmed') {
      nights.forEach((dateStr) => {
        const availRef = doc(db, 'availability', dateStr);
        batch.set(availRef, {
          date: dateStr,
          status: 'booked',
          label: 'הזמנה מאושרת',
          bookingId: booking.id,
          updatedAt: serverTimestamp(),
        });
      });
    } else if (newStatus === 'cancelled') {
      nights.forEach((dateStr) => {
        const availRef = doc(db, 'availability', dateStr);
        batch.delete(availRef);
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookingRecord(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setAvailabilityForDates(
  dates: string[],
  action: 'block' | 'booked' | 'custom_price' | 'clear',
  customPrice?: number,
  label?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    dates.slice(0, 45).forEach((dateStr) => {
      const ref = doc(db, 'availability', dateStr);
      if (action === 'clear') {
        batch.delete(ref);
      } else {
        const payload: Record<string, unknown> = {
          date: dateStr,
          status: action === 'block' ? 'blocked' : action,
          label: (label || (action === 'block' ? 'חסימת בעלים' : action === 'booked' ? 'תפוס' : 'תעריף מיוחד')).slice(0, 80),
          updatedAt: serverTimestamp(),
        };
        if (action === 'custom_price' && typeof customPrice === 'number') {
          payload.customPrice = Math.max(100, Math.min(20000, Math.round(customPrice)));
        }
        batch.set(ref, payload);
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'availability');
  }
}

export async function saveSiteContent(content: SiteContent): Promise<void> {
  const path = 'siteContent/main';
  try {
    await setDoc(doc(db, 'siteContent', 'main'), {
      heroTitle: content.heroTitle.trim().slice(0, 120),
      heroSubtitle: content.heroSubtitle.trim().slice(0, 400),
      heroCtaText: content.heroCtaText.trim().slice(0, 60),
      aboutTitle: content.aboutTitle.trim().slice(0, 120),
      aboutBody: content.aboutBody.trim().slice(0, 2000),
      midweekNight: Math.max(100, Math.min(20000, Math.round(Number(content.midweekNight) || 1250))),
      weekendNight: Math.max(100, Math.min(20000, Math.round(Number(content.weekendNight) || 1650))),
      holidayNight: Math.max(100, Math.min(20000, Math.round(Number(content.holidayNight) || 1850))),
      hourlyRateLabel: content.hourlyRateLabel.trim().slice(0, 200),
      checkInTime: content.checkInTime.trim().slice(0, 40),
      checkOutTime: content.checkOutTime.trim().slice(0, 80),
      shabbatCheckOut: content.shabbatCheckOut.trim().slice(0, 120),
      vouchersNote: content.vouchersNote.trim().slice(0, 500),
      phone: content.phone.trim().slice(0, 30),
      whatsapp: content.whatsapp.trim().slice(0, 30),
      address: content.address.trim().slice(0, 160),
      wazeUrl: content.wazeUrl.trim().slice(0, 300),
      mapsUrl: content.mapsUrl.trim().slice(0, 300),
      instagramHandle: content.instagramHandle.trim().slice(0, 80),
      facilities: content.facilities.slice(0, 30).map((f) => f.trim().slice(0, 120)).filter(Boolean),
      extras: content.extras.slice(0, 12),
      attractions: content.attractions.slice(0, 12),
      faqs: content.faqs.slice(0, 20),
      termsText: content.termsText.trim().slice(0, 8000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitGuestReview(input: {
  authorName: string;
  stayDateLabel: string;
  rating: number;
  quote: string;
  highlight: string;
  approved?: boolean;
}): Promise<void> {
  const id = sanitizeId(`rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      authorName: input.authorName.trim().slice(0, 60),
      stayDateLabel: input.stayDateLabel.trim().slice(0, 40),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      quote: input.quote.trim().slice(0, 1000),
      highlight: input.highlight.trim().slice(0, 60),
      approved: Boolean(input.approved),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleReviewApproval(reviewId: string, approved: boolean): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      approved,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addAdminUser(input: {
  uid: string;
  email: string;
  displayName: string;
  addedBy: string;
}): Promise<void> {
  const safeId = sanitizeId(input.uid);
  const path = `admins/${safeId}`;
  try {
    await setDoc(doc(db, 'admins', safeId), {
      email: input.email.trim().slice(0, 120),
      displayName: input.displayName.trim().slice(0, 80),
      addedBy: input.addedBy.slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialFirestoreData(): Promise<void> {
  try {
    await saveSiteContent(DEFAULT_SITE_CONTENT);

    const batch = writeBatch(db);
    Object.values(DEFAULT_AVAILABILITY).forEach((day) => {
      batch.set(doc(db, 'availability', day.date), {
        date: day.date,
        status: day.status,
        label: day.label || 'תפוס',
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_REVIEWS.forEach((rev) => {
      batch.set(doc(db, 'reviews', rev.id), {
        authorName: rev.authorName,
        stayDateLabel: rev.stayDateLabel,
        rating: rev.rating,
        quote: rev.quote,
        highlight: rev.highlight,
        approved: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialFirestoreData');
  }
}
