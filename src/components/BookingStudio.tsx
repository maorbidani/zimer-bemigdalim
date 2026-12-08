import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Ticket,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { createGuestBooking } from '../services/firestoreService';
import { AvailabilityDay, PaymentMethod, SiteContent } from '../types';
import {
  calculateStaySummary,
  formatCurrency,
  formatHebrewDate,
  generateBookingCode,
  getMonthDaysGrid,
  getNightPrice,
  getTodayStr,
  hasUnavailableNightInRange,
  HEBREW_MONTHS,
  HEBREW_WEEKDAYS,
  isDateUnavailable,
  isValidEmailOrEmpty,
  isValidIsraeliPhone,
} from '../utils/datePricing';

interface BookingStudioProps {
  siteContent: SiteContent;
  availabilityMap: Record<string, AvailabilityDay>;
  selectedExtraIds: string[];
  onToggleExtra: (id: string) => void;
}

type BookingStep = 'dates' | 'details' | 'terms' | 'payment' | 'confirmed';

export function BookingStudio({
  siteContent,
  availabilityMap,
  selectedExtraIds,
  onToggleExtra,
}: BookingStudioProps) {
  const todayStr = getTodayStr();
  const initialDate = new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const [checkIn, setCheckIn] = useState<string>('');
  const [checkOut, setCheckOut] = useState<string>('');
  const [rangeError, setRangeError] = useState<string>('');

  const [step, setStep] = useState<BookingStep>('dates');

  // Guest form state
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestNotes, setGuestNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Terms state
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpMonth, setCardExpMonth] = useState('');
  const [cardExpYear, setCardExpYear] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardHolderId, setCardHolderId] = useState('');
  const [installments, setInstallments] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [confirmedBookingCode, setConfirmedBookingCode] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);

  const monthCells = useMemo(() => getMonthDaysGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const staySummary = useMemo(() => {
    if (!checkIn || !checkOut) {
      return {
        nightsCount: 0,
        nightlyBreakdown: [],
        accommodationTotal: 0,
        extrasTotal: 0,
        grandTotal: 0,
      };
    }
    return calculateStaySummary(checkIn, checkOut, selectedExtraIds, siteContent, availabilityMap);
  }, [checkIn, checkOut, selectedExtraIds, siteContent, availabilityMap]);

  const handlePrevMonth = () => {
    const now = new Date();
    const minMonth = now.getFullYear() * 12 + now.getMonth();
    const targetMonth = viewYear * 12 + viewMonth - 1;
    if (targetMonth < minMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (dateStr: string, inCurrentMonth: boolean) => {
    if (!inCurrentMonth) return;
    if (dateStr < todayStr) return;

    setRangeError('');
    // If selecting check-in OR restarting selection:
    if (!checkIn || (checkIn && checkOut)) {
      if (isDateUnavailable(dateStr, availabilityMap)) {
        setRangeError('תאריך זה אינו פנוי לכניסה. אנא בחרו תאריך פנוי.');
        return;
      }
      setCheckIn(dateStr);
      setCheckOut('');
      if (step !== 'dates') setStep('dates');
      return;
    }

    // Selecting check-out
    if (dateStr <= checkIn) {
      if (isDateUnavailable(dateStr, availabilityMap)) {
        setRangeError('תאריך זה אינו פנוי לכניסה.');
        return;
      }
      setCheckIn(dateStr);
      setCheckOut('');
      return;
    }

    // Validate every night [checkIn, dateStr) is free
    if (hasUnavailableNightInRange(checkIn, dateStr, availabilityMap)) {
      setRangeError('הטווח שבחרתם כולל תאריכים תפוסים. בחרו רצף של תאריכים פנויים.');
      return;
    }

    setCheckOut(dateStr);
  };

  const handleDetailsNext = () => {
    if (guestName.trim().length < 2) {
      setFormError('אנא הזינו שם מלא.');
      return;
    }
    if (!isValidIsraeliPhone(guestPhone)) {
      setFormError('אנא הזינו מספר טלפון ישראלי תקין.');
      return;
    }
    if (!isValidEmailOrEmpty(guestEmail)) {
      setFormError('כתובת האימייל שהוזנה אינה תקינה.');
      return;
    }
    setFormError('');
    setStep('terms');
  };

  const handleConfirmBooking = async () => {
    if (!checkIn || !checkOut || staySummary.nightsCount < 1) return;
    setSubmitError('');

    if (hasUnavailableNightInRange(checkIn, checkOut, availabilityMap)) {
      setSubmitError('חלק מהתאריכים שנבחרו נתפסו זה עתה. אנא חזרו ליומן ובחרו תאריכים פנויים.');
      return;
    }

    if (paymentMethod === 'credit_card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19) {
        setSubmitError('אנא הזינו מספר כרטיס אשראי תקין.');
        return;
      }
      if (!cardExpMonth || !cardExpYear || cardCvv.trim().length < 3 || cardHolderName.trim().length < 2 || cardHolderId.trim().length < 8) {
        setSubmitError('אנא השלימו את כל פרטי האשראי ותעודת הזהות.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const bookingCode = generateBookingCode();
      const selectedExtraTitles = siteContent.extras
        .filter((ex) => selectedExtraIds.includes(ex.id))
        .map((ex) => ex.title);

      await createGuestBooking({
        bookingCode,
        guestName,
        guestPhone,
        guestEmail,
        guestNotes,
        checkIn,
        checkOut,
        nights: staySummary.nightsCount,
        selectedExtras: selectedExtraTitles,
        paymentMethod,
        cardLast4: paymentMethod === 'credit_card' ? cardNumber.replace(/\D/g, '').slice(-4) : '',
        totalPrice: staySummary.grandTotal,
      });

      setCardNumber('');
      setCardExpMonth('');
      setCardExpYear('');
      setCardCvv('');
      setCardHolderName('');
      setCardHolderId('');
      setConfirmedBookingCode(bookingCode);
      setConfirmedTotal(staySummary.grandTotal);
      setStep('confirmed');
    } catch {
      setSubmitError('לא ניתן היה לשמור את ההזמנה כרגע. אנא נסו שוב או פנו אלינו בוואטסאפ.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetBooking = () => {
    setCheckIn('');
    setCheckOut('');
    setStep('dates');
    setTermsAccepted(false);
    setSubmitError('');
  };

  const canGoPrevMonth =
    viewYear * 12 + viewMonth > new Date().getFullYear() * 12 + new Date().getMonth();

  const whatsappDigits = siteContent.whatsapp.replace(/\D/g, '');
  const whatsappBookingUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `שלום! אשמח לפרטים נוספים לגבי ההזמנה שלי (${confirmedBookingCode}) לתאריכים ${formatHebrewDate(checkIn)} - ${formatHebrewDate(checkOut)}.`
  )}`;

  const whatsappHourlyUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    'שלום! נשמח לברר על השכרת הבריכה והמתחם לפי שעות (ללא לינה).'
  )}`;

  return (
    <section id="booking" className="py-20 lg:py-28 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#8C6D46]">יומן זמינות והזמנה ישירה</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">
            בחרו תאריכי אירוח ושריינו את הסוויטה
          </h2>
          <p className="text-stone-600 text-base">
            תעריפי הלילה מוצגים בזמן אמת לפי יום בשבוע. כניסה החל מ-{siteContent.checkInTime}, יציאה עד {siteContent.checkOutTime}.
          </p>
        </div>

        <a
          href={whatsappHourlyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 hover:border-[#8C6D46] text-stone-800 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <MessageCircle className="w-4 h-4 text-[#8C6D46]" />
          <span>מעוניינים בהשכרה לפי שעות? דברו איתנו</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive RTL Calendar Panel */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 sm:p-8 shadow-[0_14px_40px_rgba(20,16,12,0.04)]">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#8C6D46]" />
              <h3 className="font-display text-2xl font-bold text-stone-900">
                {HEBREW_MONTHS[viewMonth]} {viewYear}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                disabled={!canGoPrevMonth}
                className="p-2 rounded-lg border border-stone-200 text-stone-700 hover:bg-[#F2EFE9] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                aria-label="חודש קודם"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-lg border border-stone-200 text-stone-700 hover:bg-[#F2EFE9] transition-colors cursor-pointer"
                aria-label="חודש הבא"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
            {HEBREW_WEEKDAYS.map((day) => (
              <div key={day} className="text-xs font-medium text-stone-500 py-1.5">
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              if (!cell.inCurrentMonth) {
                return <div key={cell.dateStr} className="h-14 sm:h-16 rounded-lg bg-stone-50/40" />;
              }

              const isPast = cell.dateStr < todayStr;
              const unavailable = isDateUnavailable(cell.dateStr, availabilityMap);
              const isStart = cell.dateStr === checkIn;
              const isEnd = cell.dateStr === checkOut;
              const isInRange = Boolean(checkIn && checkOut && cell.dateStr > checkIn && cell.dateStr < checkOut);
              const nightPrice = getNightPrice(cell.dateStr, siteContent, availabilityMap);

              // Checkout on an unavailable day is allowed ONLY if all previous nights are free!
              const canBeCheckoutTarget =
                Boolean(checkIn && !checkOut && cell.dateStr > checkIn) &&
                !hasUnavailableNightInRange(checkIn, cell.dateStr, availabilityMap);

              const disabled = isPast || (unavailable && !canBeCheckoutTarget);

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleDayClick(cell.dateStr, cell.inCurrentMonth)}
                  className={`relative h-14 sm:h-16 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 transition-all ${
                    isStart || isEnd
                      ? 'bg-[#8C6D46] border-[#8C6D46] text-white font-semibold cursor-pointer'
                      : isInRange
                      ? 'bg-[#EDE4D6] border-[#D7C6AF] text-stone-900 font-medium cursor-pointer'
                      : unavailable && !canBeCheckoutTarget
                      ? 'bg-stone-100 border-stone-200/80 text-stone-400 cursor-not-allowed'
                      : isPast
                      ? 'bg-stone-50 border-stone-100 text-stone-300 cursor-not-allowed'
                      : 'bg-white border-stone-200 hover:border-[#8C6D46] hover:bg-[#FAF8F5] text-stone-900 cursor-pointer'
                  }`}
                >
                  <span className={`text-sm font-mono-num ${unavailable && !canBeCheckoutTarget ? 'line-through' : ''}`}>
                    {cell.dayNum}
                  </span>
                  {!isPast && (
                    <span
                      className={`text-[10px] font-mono-num leading-none ${
                        isStart || isEnd
                          ? 'text-white/90'
                          : unavailable && !canBeCheckoutTarget
                          ? 'text-stone-400'
                          : 'text-stone-500'
                      }`}
                    >
                      {unavailable && !canBeCheckoutTarget ? 'תפוס' : formatCurrency(nightPrice)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="mt-6 pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-600">
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded border border-stone-300 bg-white inline-block" />
                <span>פנוי להזמנה</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-[#8C6D46] inline-block" />
                <span>כניסה / יציאה</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-stone-200 inline-block" />
                <span>תפוס / חסום</span>
              </div>
            </div>
            <span className="font-mono-num text-stone-500">
              אמצ״ש {formatCurrency(siteContent.midweekNight)} · סופ״ש {formatCurrency(siteContent.weekendNight)}
            </span>
          </div>

          {rangeError && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              {rangeError}
            </div>
          )}
        </div>

        {/* Right Side: Live Reservation & Checkout Panel */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_14px_40px_rgba(20,16,12,0.05)]">
          {/* Step Progress Bar (when not confirmed) */}
          {step !== 'confirmed' && (
            <div className="flex items-center justify-between text-xs font-medium text-stone-500 pb-4 border-b border-stone-200">
              <span className={step === 'dates' ? 'text-[#8C6D46] font-semibold' : ''}>1. תאריכים ותוספות</span>
              <span aria-hidden="true">/</span>
              <span className={step === 'details' ? 'text-[#8C6D46] font-semibold' : ''}>2. פרטים</span>
              <span aria-hidden="true">/</span>
              <span className={step === 'terms' ? 'text-[#8C6D46] font-semibold' : ''}>3. תקנון</span>
              <span aria-hidden="true">/</span>
              <span className={step === 'payment' ? 'text-[#8C6D46] font-semibold' : ''}>4. תשלום</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
          {/* STEP 1: DATES & EXTRAS */}
          {step === 'dates' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                  <div className="text-xs text-stone-500 mb-1">תאריך כניסה ({siteContent.checkInTime})</div>
                  <div className="font-mono-num text-base font-semibold text-stone-900">
                    {checkIn ? formatHebrewDate(checkIn) : 'בחרו מהיומן'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                  <div className="text-xs text-stone-500 mb-1">תאריך יציאה ({siteContent.checkOutTime})</div>
                  <div className="font-mono-num text-base font-semibold text-stone-900">
                    {checkOut ? formatHebrewDate(checkOut) : 'בחרו תאריך יציאה'}
                  </div>
                </div>
              </div>

              {/* Extras Checkboxes */}
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-stone-900">שדרגו את החופשה (אופציונלי)</div>
                <div className="space-y-2">
                  {siteContent.extras.map((ex) => {
                    const checked = selectedExtraIds.includes(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => onToggleExtra(ex.id)}
                        className={`w-full text-right p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          checked
                            ? 'bg-[#FAF6F0] border-[#8C6D46]'
                            : 'bg-white border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                              checked ? 'bg-[#8C6D46] border-[#8C6D46] text-white' : 'border-stone-300 bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-stone-900">{ex.title}</div>
                            <div className="text-xs text-stone-500">{ex.priceLabel}</div>
                          </div>
                        </div>
                        <span className="text-xs font-mono-num font-medium text-stone-700 shrink-0">
                          {ex.estimatedCost > 0 ? `+${formatCurrency(ex.estimatedCost)}` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Breakdown */}
              {staySummary.nightsCount > 0 ? (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2.5">
                  <div className="flex items-center justify-between text-sm text-stone-600">
                    <span>{`אירוח (${staySummary.nightsCount} לילות)`}</span>
                    <span className="font-mono-num font-medium text-stone-900">
                      {formatCurrency(staySummary.accommodationTotal)}
                    </span>
                  </div>
                  {staySummary.extrasTotal > 0 && (
                    <div className="flex items-center justify-between text-sm text-stone-600">
                      <span>תוספות נבחרות</span>
                      <span className="font-mono-num font-medium text-stone-900">
                        {formatCurrency(staySummary.extrasTotal)}
                      </span>
                    </div>
                  )}
                  <div className="pt-2.5 border-t border-stone-200 flex items-center justify-between">
                    <span className="text-base font-bold text-stone-900">סה״כ לתשלום</span>
                    <span className="font-mono-num text-xl font-bold text-[#8C6D46]">
                      {formatCurrency(staySummary.grandTotal)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 text-sm text-stone-600">
                  בחרו תאריך כניסה ותאריך יציאה ביומן כדי לראות פירוט מחיר מלא ולהמשיך להזמנה.
                </div>
              )}

              <button
                type="button"
                disabled={staySummary.nightsCount < 1}
                onClick={() => setStep('details')}
                className="w-full py-3 px-5 bg-[#8C6D46] hover:bg-[#725736] disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors cursor-pointer"
              >
                המשך לפרטי האורחים
              </button>
            </div>
          )}

          {/* STEP 2: GUEST DETAILS */}
          {step === 'details' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#FAF8F5] px-4 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm">
                <span className="font-mono-num text-stone-700">
                  {formatHebrewDate(checkIn)} — {formatHebrewDate(checkOut)} ({staySummary.nightsCount} לילות)
                </span>
                <span className="font-mono-num font-bold text-stone-900">{formatCurrency(staySummary.grandTotal)}</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  שם מלא <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="ישראל ישראלי"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:border-[#8C6D46]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  טלפון נייד <span className="text-red-600">*</span>
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="050-0000000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm text-right font-mono-num focus:border-[#8C6D46]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  אימייל (לקבלת אישור הזמנה)
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm text-right focus:border-[#8C6D46]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  הערות ובקשות מיוחדות (שובר מילואים / הבראה / חגיגה)
                </label>
                <textarea
                  rows={3}
                  value={guestNotes}
                  onChange={(e) => setGuestNotes(e.target.value)}
                  placeholder="לדוגמה: חוגגים יום נישואין, מעוניינים בשובר פייטר או ארוחת בוקר..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:border-[#8C6D46]"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
                  {formError}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('dates')}
                  className="px-4 py-3 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 text-sm font-medium cursor-pointer"
                >
                  חזרה
                </button>
                <button
                  type="button"
                  onClick={handleDetailsNext}
                  className="flex-1 py-3 px-5 bg-[#8C6D46] hover:bg-[#725736] text-white font-medium rounded-xl transition-colors cursor-pointer"
                >
                  המשך לתקנון האירוח
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: TERMS & CONDITIONS */}
          {step === 'terms' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#FAF8F5] px-4 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm">
                <span className="font-mono-num text-stone-700">
                  {formatHebrewDate(checkIn)} — {formatHebrewDate(checkOut)}
                </span>
                <span className="font-mono-num font-bold text-stone-900">{formatCurrency(staySummary.grandTotal)}</span>
              </div>

              <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 max-h-64 overflow-y-auto text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                {siteContent.termsText}
              </div>

              <label className="flex items-center gap-3 cursor-pointer py-1 select-none">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="w-5 h-5 accent-[#8C6D46] rounded cursor-pointer"
                />
                <span className="text-sm font-medium text-stone-900">
                  קראתי ואני מאשר את תקנון האירוח ומדיניות הביטולים
                </span>
              </label>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="px-4 py-3 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 text-sm font-medium cursor-pointer"
                >
                  חזרה
                </button>
                <button
                  type="button"
                  disabled={!termsAccepted}
                  onClick={() => setStep('payment')}
                  className="flex-1 py-3 px-5 bg-[#8C6D46] hover:bg-[#725736] disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors cursor-pointer"
                >
                  למעבר לתשלום מאובטח
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: PAYMENT & SUBMISSION */}
          {step === 'payment' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#FAF8F5] px-4 py-3 rounded-xl border border-stone-200">
                <div>
                  <div className="text-xs text-stone-500">סיכום הזמנה — הצימר במגדלים</div>
                  <div className="font-mono-num text-sm font-semibold text-stone-900">
                    {formatHebrewDate(checkIn)} — {formatHebrewDate(checkOut)} ({staySummary.nightsCount} לילות)
                  </div>
                </div>
                <div className="font-mono-num text-lg font-bold text-[#8C6D46]">
                  {formatCurrency(staySummary.grandTotal)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'credit_card' as PaymentMethod, label: 'אשראי מאובטח', Icon: CreditCard },
                  { id: 'google_pay' as PaymentMethod, label: 'Google Pay', Icon: Smartphone },
                  { id: 'voucher_miluim' as PaymentMethod, label: 'שובר מילואים / פייטר', Icon: Ticket },
                  { id: 'phone_coordination' as PaymentMethod, label: 'תיאום טלפוני / ביט', Icon: MessageCircle },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`p-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      paymentMethod === id
                        ? 'bg-[#FAF6F0] border-[#8C6D46] text-stone-900'
                        : 'bg-white border-stone-200 text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#8C6D46] shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>

              {paymentMethod === 'credit_card' && (
                <div className="space-y-3 p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">מספר כרטיס</label>
                    <input
                      type="text"
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4580 0000 0000 0000"
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono-num text-right"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">חודש</label>
                      <select
                        value={cardExpMonth}
                        onChange={(e) => setCardExpMonth(e.target.value)}
                        className="w-full px-2 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono-num"
                      >
                        <option value="">חודש</option>
                        {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">שנה</label>
                      <select
                        value={cardExpYear}
                        onChange={(e) => setCardExpYear(e.target.value)}
                        className="w-full px-2 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono-num"
                      >
                        <option value="">שנה</option>
                        {['2026', '2027', '2028', '2029', '2030', '2031'].map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">CVV</label>
                      <input
                        type="password"
                        dir="ltr"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="123"
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono-num text-right"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">שם בעל הכרטיס</label>
                      <input
                        type="text"
                        value={cardHolderName}
                        onChange={(e) => setCardHolderName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">ת.ז. בעל הכרטיס</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={10}
                        value={cardHolderId}
                        onChange={(e) => setCardHolderId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono-num text-right"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">מספר תשלומים</label>
                    <select
                      value={installments}
                      onChange={(e) => setInstallments(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono-num"
                    >
                      <option value="1">תשלום אחד (ללא ריבית)</option>
                      <option value="2">2 תשלומים</option>
                      <option value="3">3 תשלומים</option>
                    </select>
                  </div>
                </div>
              )}

              {paymentMethod !== 'credit_card' && (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 text-sm text-stone-700 leading-relaxed">
                  {paymentMethod === 'voucher_miluim' &&
                    'ההזמנה תישלח לאישור הבעלים ונחזור אליכם טלפונית למימוש שובר המילואים (פייטר) או הספא הזוגי.'}
                  {paymentMethod === 'google_pay' &&
                    'בקשת ההזמנה תועבר לאישור מיידי וקישור השלמת תשלום מהיר ב-Google Pay יישלח אליכם.'}
                  {paymentMethod === 'phone_coordination' &&
                    'ההזמנה תישמר במערכת להמתנה לאישור הבעלים, ונחזור אליכם טלפונית או בביט להשלמת השריון.'}
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-stone-500">
                <Lock className="w-3.5 h-3.5 text-[#8C6D46]" />
                <span>תקשורת מוצפנת בתקן SSL · ההזמנה מועברת ישירות לבעלי הצימר לאישור</span>
              </div>

              {submitError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
                  {submitError}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep('terms')}
                  className="px-4 py-3 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 text-sm font-medium cursor-pointer"
                >
                  חזרה
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmBooking}
                  className="flex-1 py-3 px-5 bg-[#8C6D46] hover:bg-[#725736] disabled:opacity-60 text-white font-medium rounded-xl transition-colors cursor-pointer"
                >
                  {submitting ? 'שולח הזמנה...' : `אישור ושליחת הזמנה (${formatCurrency(staySummary.grandTotal)})`}
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: CONFIRMATION RECEIPT */}
          {step === 'confirmed' && (
            <div className="space-y-5 text-center py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-700">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-2xl font-bold text-stone-900">
                  בקשת ההזמנה נקלטה בהצלחה!
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  תודה {guestName}, ההזמנה הועברה בזמן אמת לבעלי הצימר לאישור סופי וחסימת התאריכים.
                </p>
              </div>

              <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 text-right space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-500">מספר הזמנה</span>
                  <span className="font-mono-num font-bold text-stone-900">{confirmedBookingCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">תאריכי אירוח</span>
                  <span className="font-mono-num text-stone-900">
                    {formatHebrewDate(checkIn)} — {formatHebrewDate(checkOut)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">סכום משוער</span>
                  <span className="font-mono-num font-bold text-[#8C6D46]">{formatCurrency(confirmedTotal)}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={whatsappBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-xl transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>שליחת הודעה לבעלי הצימר</span>
                </a>
                <button
                  type="button"
                  onClick={resetBooking}
                  className="py-3 px-4 border border-stone-200 hover:bg-stone-50 text-stone-700 text-sm font-medium rounded-xl cursor-pointer"
                >
                  הזמנה חדשה
                </button>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>

          {/* Trust bar */}
          <div className="pt-4 border-t border-stone-200 flex items-center gap-2 text-xs text-stone-500">
            <ShieldCheck className="w-4 h-4 text-[#8C6D46] shrink-0" />
            <span>{siteContent.vouchersNote}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
