export interface ExtraOption {
  id: string;
  title: string;
  description: string;
  priceLabel: string;
  estimatedCost: number;
  imageKey: 'spa' | 'dining' | 'terrace' | 'pool';
}

export interface AttractionGroup {
  id: string;
  category: string;
  title: string;
  items: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteContent {
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  aboutTitle: string;
  aboutBody: string;
  midweekNight: number;
  weekendNight: number;
  holidayNight: number;
  hourlyRateLabel: string;
  checkInTime: string;
  checkOutTime: string;
  shabbatCheckOut: string;
  vouchersNote: string;
  phone: string;
  whatsapp: string;
  address: string;
  wazeUrl: string;
  mapsUrl: string;
  instagramHandle: string;
  facilities: string[];
  extras: ExtraOption[];
  attractions: AttractionGroup[];
  faqs: FaqItem[];
  termsText: string;
}

export type AvailabilityStatus = 'booked' | 'blocked' | 'custom_price';

export interface AvailabilityDay {
  date: string; // YYYY-MM-DD
  status: AvailabilityStatus;
  customPrice?: number;
  label?: string;
  bookingId?: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';
export type PaymentMethod = 'credit_card' | 'google_pay' | 'voucher_miluim' | 'phone_coordination';

export interface BookingRecord {
  id: string;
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
  status: BookingStatus;
  ownerNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GuestReview {
  id: string;
  authorName: string;
  stayDateLabel: string;
  rating: number;
  quote: string;
  highlight: string;
  approved: boolean;
  createdAtMs: number;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  displayName: string;
  addedBy: string;
}
