import { AvailabilityDay, SiteContent } from '../types';

export const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

export const HEBREW_WEEKDAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseDateStr(dateStr);
  dt.setDate(dt.getDate() + days);
  return toDateStr(dt);
}

export function formatHebrewDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

export function formatCurrency(amount: number): string {
  return `₪${Math.round(amount).toLocaleString('he-IL')}`;
}

export function getTodayStr(): string {
  return toDateStr(new Date());
}

/**
 * Returns nights array [checkIn, ..., checkOut - 1]
 */
export function getNightsInRange(checkIn: string, checkOut: string): string[] {
  const nights: string[] = [];
  if (!checkIn || !checkOut || checkOut <= checkIn) return nights;
  let curr = checkIn;
  let guard = 0;
  while (curr < checkOut && guard < 31) {
    nights.push(curr);
    curr = addDays(curr, 1);
    guard++;
  }
  return nights;
}

/**
 * Computes nightly rate for a specific YYYY-MM-DD date.
 * Thursday (4) and Friday (5) and Saturday (6) nights default to weekend rate unless overridden.
 */
export function getNightPrice(
  dateStr: string,
  siteContent: SiteContent,
  availabilityMap: Record<string, AvailabilityDay>
): number {
  const override = availabilityMap[dateStr];
  if (override && typeof override.customPrice === 'number' && override.customPrice >= 100) {
    return override.customPrice;
  }
  const dayOfWeek = parseDateStr(dateStr).getDay(); // 0=Sun ... 4=Thu, 5=Fri, 6=Sat
  if (dayOfWeek === 4 || dayOfWeek === 5) {
    return siteContent.weekendNight;
  }
  return siteContent.midweekNight;
}

export function isDateUnavailable(
  dateStr: string,
  availabilityMap: Record<string, AvailabilityDay>
): boolean {
  const entry = availabilityMap[dateStr];
  if (!entry) return false;
  return entry.status === 'booked' || entry.status === 'blocked';
}

export function hasUnavailableNightInRange(
  checkIn: string,
  checkOut: string,
  availabilityMap: Record<string, AvailabilityDay>
): boolean {
  const nights = getNightsInRange(checkIn, checkOut);
  if (nights.length === 0) return true;
  return nights.some((n) => isDateUnavailable(n, availabilityMap));
}

export function calculateStaySummary(
  checkIn: string,
  checkOut: string,
  selectedExtraIds: string[],
  siteContent: SiteContent,
  availabilityMap: Record<string, AvailabilityDay>
): {
  nightsCount: number;
  nightlyBreakdown: { date: string; price: number }[];
  accommodationTotal: number;
  extrasTotal: number;
  grandTotal: number;
} {
  const nights = getNightsInRange(checkIn, checkOut);
  const nightlyBreakdown = nights.map((date) => ({
    date,
    price: getNightPrice(date, siteContent, availabilityMap),
  }));
  const accommodationTotal = nightlyBreakdown.reduce((sum, item) => sum + item.price, 0);
  const extrasTotal = siteContent.extras
    .filter((ex) => selectedExtraIds.includes(ex.id))
    .reduce((sum, ex) => sum + (Number.isFinite(ex.estimatedCost) ? ex.estimatedCost : 0), 0);

  return {
    nightsCount: nights.length,
    nightlyBreakdown,
    accommodationTotal,
    extrasTotal,
    grandTotal: accommodationTotal + extrasTotal,
  };
}

export function getMonthDaysGrid(year: number, monthIndex: number): {
  dateStr: string;
  dayNum: number;
  inCurrentMonth: boolean;
}[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const startDayOfWeek = firstOfMonth.getDay(); // 0 = Sunday (RTL first column)
  const gridStart = new Date(year, monthIndex, 1 - startDayOfWeek, 12, 0, 0, 0);

  const cells: { dateStr: string; dayNum: number; inCurrentMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart);
    dt.setDate(gridStart.getDate() + i);
    cells.push({
      dateStr: toDateStr(dt),
      dayNum: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function isValidIsraeliPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 12 && (digits.startsWith('0') || digits.startsWith('972'));
}

export function isValidEmailOrEmpty(email: string): boolean {
  if (!email.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'MG-';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
