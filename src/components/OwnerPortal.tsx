import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Database,
  Edit3,
  Eye,
  EyeOff,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Save,
  Search,
  Shield,
  Star,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from '../firebase';
import {
  addAdminUser,
  createGuestBooking,
  deleteBookingRecord,
  deleteReview,
  removeAdminUser,
  saveSiteContent,
  seedInitialFirestoreData,
  setAvailabilityForDates,
  submitGuestReview,
  toggleReviewApproval,
  updateBookingStatusAndAvailability,
} from '../services/firestoreService';
import {
  AdminUserRecord,
  AvailabilityDay,
  BookingRecord,
  BookingStatus,
  GuestReview,
  SiteContent,
} from '../types';
import {
  formatCurrency,
  formatHebrewDate,
  generateBookingCode,
  getMonthDaysGrid,
  getNightPrice,
  getNightsInRange,
  HEBREW_MONTHS,
  HEBREW_WEEKDAYS,
} from '../utils/datePricing';

interface OwnerPortalProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  siteContent: SiteContent;
  hasRemoteSiteContent: boolean;
  availabilityMap: Record<string, AvailabilityDay>;
  hasRemoteAvailability: boolean;
  bookings: BookingRecord[];
  reviews: GuestReview[];
  admins: AdminUserRecord[];
  onExitPortal: () => void;
}

type AdminTab = 'bookings' | 'calendar' | 'cms' | 'reviews';

export function OwnerPortal({
  user,
  authReady,
  isAdmin,
  siteContent,
  hasRemoteSiteContent,
  availabilityMap,
  hasRemoteAvailability,
  bookings,
  reviews,
  admins,
  onExitPortal,
}: OwnerPortalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Bookings state
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [ownerNotesDraft, setOwnerNotesDraft] = useState<Record<string, string>>({});
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Manual booking modal
  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualCheckIn, setManualCheckIn] = useState('');
  const [manualCheckOut, setManualCheckOut] = useState('');
  const [manualPrice, setManualPrice] = useState('1500');
  const [manualNotes, setManualNotes] = useState('');
  const [manualSaving, setManualSaving] = useState(false);

  // Calendar management state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [customPriceInput, setCustomPriceInput] = useState('1750');
  const [blockLabelInput, setBlockLabelInput] = useState('חסימת בעלים');
  const [calSaving, setCalSaving] = useState(false);

  // CMS Draft state
  const [cmsDraft, setCmsDraft] = useState<SiteContent>(siteContent);
  const [cmsDirty, setCmsDirty] = useState(false);
  const [cmsSaving, setCmsSaving] = useState(false);
  const [newFacilityText, setNewFacilityText] = useState('');

  useEffect(() => {
    if (!cmsDirty) {
      setCmsDraft(siteContent);
    }
  }, [siteContent, cmsDirty]);

  const updateCms = (patch: Partial<SiteContent>) => {
    setCmsDirty(true);
    setCmsDraft((prev) => ({ ...prev, ...patch }));
  };

  // Reviews & Admins state
  const [newRevName, setNewRevName] = useState('');
  const [newRevDate, setNewRevDate] = useState('');
  const [newRevHighlight, setNewRevHighlight] = useState('');
  const [newRevQuote, setNewRevQuote] = useState('');
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  // Sync CMS draft when user resets
  const resetCmsDraft = () => {
    setCmsDraft(siteContent);
    setCmsDirty(false);
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'שגיאה בהתחברות עם Google');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    try {
      await seedInitialFirestoreData();
      setCmsDraft(siteContent);
      showToast('נתוני ברירת המחדל פורסמו לענן בהצלחה!');
    } catch {
      showToast('אירעה שגיאה בפרסום הנתונים.');
    } finally {
      setSeeding(false);
    }
  };

  // KPI metrics
  const kpis = useMemo(() => {
    const pendingCount = bookings.filter((b) => b.status === 'pending').length;
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
    const confirmedRevenue = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

    const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
    const occupiedDaysInViewMonth = Object.values(availabilityMap).filter(
      (d) => d.date.startsWith(monthPrefix) && (d.status === 'booked' || d.status === 'blocked')
    ).length;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const occupancyPct = Math.round((occupiedDaysInViewMonth / daysInMonth) * 100);

    return {
      pendingCount,
      confirmedCount: confirmedBookings.length,
      confirmedRevenue,
      occupiedDaysInViewMonth,
      occupancyPct,
    };
  }, [bookings, availabilityMap, calYear, calMonth]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (bookingFilter !== 'all' && b.status !== bookingFilter) return false;
      if (bookingSearch.trim()) {
        const q = bookingSearch.trim().toLowerCase();
        return (
          b.guestName.toLowerCase().includes(q) ||
          b.guestPhone.toLowerCase().includes(q) ||
          b.bookingCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, bookingFilter, bookingSearch]);

  const monthCells = useMemo(() => getMonthDaysGrid(calYear, calMonth), [calYear, calMonth]);

  // --- Auth Gate Screen ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="text-sm text-stone-600">טוען הרשאות מערכת...</div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 sm:p-8" dir="rtl">
        <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#8C6D46]">גישה מאובטחת לבעלים</span>
            <button
              type="button"
              onClick={onExitPortal}
              className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>חזרה לאתר האורחים</span>
            </button>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-stone-900">פורטל ניהול — הצימר במגדלים</h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              כאן תוכלו לאשר או לבטל הזמנות, לנהל תאריכים תפוסים ומחירים מיוחדים, ולערוך את כל התוכן והמחירון באתר האורחים.
            </p>
          </div>

          {!user ? (
            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-xl transition-colors cursor-pointer"
            >
              {authLoading ? 'מתחבר...' : 'התחברות בעלי הצימר באמצעות Google'}
            </button>
          ) : (
            <div className="space-y-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950">
              <div className="font-semibold">החשבון המחובר אינו מוגדר עדיין כמנהל</div>
              <div className="text-xs space-y-1">
                <div>אימייל: <span className="font-mono-num">{user.email}</span></div>
                <div className="flex items-center gap-2">
                  <span>UID: <span className="font-mono-num">{user.uid}</span></span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(user.uid)}
                    className="p-1 rounded bg-white border border-amber-300 text-amber-900 cursor-pointer"
                    title="העתק UID"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-amber-900">
                בקשו מהבעלים הראשי ({BOOTSTRAPPED_ADMIN_EMAIL}) להוסיף את ה-UID שלכם בלשונית ההרשאות, או התחברו עם חשבון הבעלים.
              </p>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="w-full py-2 bg-white border border-amber-300 text-amber-950 text-xs font-medium rounded-lg cursor-pointer"
              >
                החלף חשבון Google
              </button>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {authError}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Handlers inside Admin Dashboard ---
  const handleBookingAction = async (booking: BookingRecord, status: BookingStatus) => {
    setBusyBookingId(booking.id);
    try {
      const notes = ownerNotesDraft[booking.id] ?? booking.ownerNotes;
      await updateBookingStatusAndAvailability(booking, status, notes);
      showToast(
        status === 'confirmed'
          ? `ההזמנה של ${booking.guestName} אושרה והתאריכים נחסמו ביומן!`
          : `ההזמנה של ${booking.guestName} בוטלה והתאריכים שוחררו.`
      );
    } catch {
      showToast('שגיאה בעדכון ההזמנה.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleSaveManualBooking = async () => {
    if (!manualName.trim() || !manualPhone.trim() || !manualCheckIn || !manualCheckOut || manualCheckOut <= manualCheckIn) {
      showToast('אנא מלאו שם, טלפון ותאריכי כניסה ויציאה תקינים.');
      return;
    }
    setManualSaving(true);
    try {
      const nights = getNightsInRange(manualCheckIn, manualCheckOut).length;
      const code = generateBookingCode();
      const id = await createGuestBooking({
        bookingCode: code,
        guestName: manualName,
        guestPhone: manualPhone,
        guestEmail: '',
        guestNotes: manualNotes || 'הזמנה ידנית ע״י הבעלים',
        checkIn: manualCheckIn,
        checkOut: manualCheckOut,
        nights,
        selectedExtras: [],
        paymentMethod: 'phone_coordination',
        cardLast4: '',
        totalPrice: Number(manualPrice) || 1500,
        status: 'confirmed',
        ownerNotes: manualNotes,
      });

      await setAvailabilityForDates(
        getNightsInRange(manualCheckIn, manualCheckOut),
        'booked',
        undefined,
        'הזמנה מאושרת'
      );

      setManualOpen(false);
      setManualName('');
      setManualPhone('');
      setManualNotes('');
      showToast(`הזמנה ${code} (${id.slice(0, 6)}) נוצרה והתאריכים נחסמו!`);
    } catch {
      showToast('שגיאה ביצירת ההזמנה.');
    } finally {
      setManualSaving(false);
    }
  };

  const toggleDateSelection = (dateStr: string) => {
    setSelectedDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr].sort()
    );
  };

  const handleApplyCalendarAction = async (action: 'block' | 'booked' | 'custom_price' | 'clear') => {
    if (selectedDates.length === 0) {
      showToast('בחרו לפחות תאריך אחד בלוח השנה.');
      return;
    }
    setCalSaving(true);
    try {
      await setAvailabilityForDates(
        selectedDates,
        action,
        Number(customPriceInput),
        blockLabelInput
      );
      setSelectedDates([]);
      showToast('היומן עודכן בהצלחה בזמן אמת!');
    } catch {
      showToast('שגיאה בעדכון היומן.');
    } finally {
      setCalSaving(false);
    }
  };

  const handleSaveCms = async () => {
    if (cmsDraft.heroTitle.trim().length < 2 || cmsDraft.aboutBody.trim().length < 10) {
      showToast('יש למלא כותרת ראשית (לפחות 2 תווים) ותיאור מקום (לפחות 10 תווים).');
      return;
    }
    setCmsSaving(true);
    try {
      await saveSiteContent(cmsDraft);
      setCmsDirty(false);
      showToast('כל השינויים פורסמו לאתר האורחים בהצלחה!');
    } catch {
      showToast('שגיאה בשמירת תוכן האתר.');
    } finally {
      setCmsSaving(false);
    }
  };

  const handleAddOwnerReview = async () => {
    if (newRevName.trim().length < 2 || newRevQuote.trim().length < 5) {
      showToast('מלאו שם אורח וציטוט ההמלצה.');
      return;
    }
    try {
      await submitGuestReview({
        authorName: newRevName,
        stayDateLabel: newRevDate || '2026',
        rating: 5,
        quote: newRevQuote,
        highlight: newRevHighlight || 'חופשה בצימר במגדלים',
        approved: true,
      });
      setNewRevName('');
      setNewRevDate('');
      setNewRevHighlight('');
      setNewRevQuote('');
      showToast('ההמלצה נוספה ופורסמה באתר!');
    } catch {
      showToast('שגיאה בהוספת המלצה.');
    }
  };

  const handleAddCoOwner = async () => {
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) {
      showToast('מלאו UID, אימייל ושם מלא.');
      return;
    }
    try {
      await addAdminUser({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        displayName: newAdminName.trim(),
        addedBy: user.uid,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showToast('מנהל חדש נוסף בהצלחה!');
    } catch {
      showToast('שגיאה בהוספת מנהל.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F3EF] text-stone-900 flex flex-col" dir="rtl">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 h-16 bg-white border-b border-stone-200 px-4 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-xl font-bold text-stone-900 whitespace-nowrap shrink-0">
            הצימר במגדלים
          </span>
          <span className="text-stone-300 hidden sm:inline">/</span>
          <span className="text-sm text-stone-600 hidden sm:inline truncate">ניהול הזמנות ותוכן</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExitPortal}
            className="px-3.5 py-2 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs sm:text-sm font-medium text-stone-700 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#8C6D46]" />
            <span>צפייה באתר הלקוח</span>
          </button>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-600 cursor-pointer"
            title="התנתקות"
            aria-label="התנתקות"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 left-5 z-50 bg-stone-900 text-white px-4 py-3 rounded-xl text-sm shadow-lg border border-stone-700">
          {toastMsg}
        </div>
      )}

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8 flex-1">
        {/* Seed Cloud Prompt if empty */}
        {(!hasRemoteSiteContent || !hasRemoteAvailability) && (
          <div className="bg-white border border-[#D8C7AF] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-semibold text-stone-900 text-sm flex items-center gap-2">
                <Database className="w-4 h-4 text-[#8C6D46]" />
                <span>חיבור ראשוני למסד הנתונים בענן</span>
              </div>
              <p className="text-xs text-stone-600">
                כדי שהעריכות והתאריכים התפוסים יישמרו במסד הנתונים, לחצו פעם אחת לטעינת תוכן והגדרות הבסיס לענן.
              </p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedCloud}
              className="px-4 py-2.5 bg-[#8C6D46] hover:bg-[#725736] text-white text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {seeding ? 'טוען נתונים...' : 'פרסום נתוני בסיס לענן'}
            </button>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <div className="text-xs text-stone-500">ממתינות לאישור</div>
            <div className="font-mono-num text-3xl font-bold text-amber-700 mt-1">{kpis.pendingCount}</div>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <div className="text-xs text-stone-500">הזמנות מאושרות</div>
            <div className="font-mono-num text-3xl font-bold text-emerald-700 mt-1">{kpis.confirmedCount}</div>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <div className="text-xs text-stone-500">תפוסת החודש המוצג</div>
            <div className="font-mono-num text-3xl font-bold text-stone-900 mt-1">
              {kpis.occupancyPct}%
              <span className="text-xs font-normal text-stone-500 mr-2">
                ({kpis.occupiedDaysInViewMonth} לילות)
              </span>
            </div>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <div className="text-xs text-stone-500">הכנסות מאושרות</div>
            <div className="font-mono-num text-3xl font-bold text-[#8C6D46] mt-1">
              {formatCurrency(kpis.confirmedRevenue)}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-stone-200 rounded-xl">
          {[
            { id: 'bookings' as AdminTab, label: `הזמנות ואישורים (${bookings.length})`, Icon: ClipboardList },
            { id: 'calendar' as AdminTab, label: 'יומן תאריכים ותמחור', Icon: Calendar },
            { id: 'cms' as AdminTab, label: 'עריכת אתר הלקוח', Icon: Edit3 },
            { id: 'reviews' as AdminTab, label: 'המלצות והרשאות', Icon: Shield },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
              }}
              className={`px-4 py-2.5 text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === id
                  ? 'bg-[#8C6D46] text-white'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: BOOKINGS & APPROVALS */}
        {activeTab === 'bookings' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-stone-200 rounded-xl">
                {(
                  [
                    { id: 'all', label: 'הכל' },
                    { id: 'pending', label: 'ממתינות לאישור' },
                    { id: 'confirmed', label: 'מאושרות' },
                    { id: 'cancelled', label: 'בוטלו' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBookingFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      bookingFilter === f.id
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="חיפוש שם, טלפון או קוד..."
                    className="w-full pr-9 pl-3 py-2 bg-white border border-stone-200 rounded-lg text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setManualOpen(true)}
                  className="px-4 py-2 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>הזמנה ידנית</span>
                </button>
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-2">
                <p className="text-base font-semibold text-stone-800">אין הזמנות להצגה בסינון זה</p>
                <p className="text-sm text-stone-500">
                  הזמנות חדשות שאורחים שולחים מהאתר יופיעו כאן באופן מיידי לאישורכם.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((booking) => {
                  const isBusy = busyBookingId === booking.id;
                  const noteVal = ownerNotesDraft[booking.id] ?? booking.ownerNotes;

                  return (
                    <div
                      key={booking.id}
                      className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-100">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono-num text-xs font-semibold text-stone-500">
                              {booking.bookingCode}
                            </span>
                            <h3 className="text-lg font-bold text-stone-900">{booking.guestName}</h3>
                            {/* Status indicator with explicit icon + text */}
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
                                booking.status === 'confirmed'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : booking.status === 'cancelled'
                                  ? 'bg-red-50 border-red-200 text-red-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                              }`}
                            >
                              {booking.status === 'confirmed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                              {booking.status === 'cancelled' && <XCircle className="w-3.5 h-3.5" />}
                              {booking.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                              <span>
                                {booking.status === 'confirmed'
                                  ? 'מאושרת'
                                  : booking.status === 'cancelled'
                                  ? 'בוטלה'
                                  : 'ממתינה לאישור'}
                              </span>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-sm text-stone-600">
                            <a
                              href={`tel:${booking.guestPhone}`}
                              className="inline-flex items-center gap-1.5 hover:text-[#8C6D46] font-mono-num"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>{booking.guestPhone}</span>
                            </a>
                            <a
                              href={`https://wa.me/972${booking.guestPhone.replace(/\D/g, '').replace(/^0/, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline text-xs font-medium"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>וואטסאפ לאורח</span>
                            </a>
                            {booking.guestEmail && <span className="text-xs text-stone-500">{booking.guestEmail}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-6 bg-[#FAF8F5] border border-stone-200 rounded-xl px-4 py-2.5">
                          <div>
                            <div className="text-[11px] text-stone-500">תאריכי אירוח ({booking.nights} לילות)</div>
                            <div className="font-mono-num text-sm font-semibold text-stone-900">
                              {formatHebrewDate(booking.checkIn)} — {formatHebrewDate(booking.checkOut)}
                            </div>
                          </div>
                          <div className="border-r border-stone-200 pr-5">
                            <div className="text-[11px] text-stone-500">סה״כ לתשלום</div>
                            <div className="font-mono-num text-base font-bold text-[#8C6D46]">
                              {formatCurrency(booking.totalPrice)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Extras & Notes */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <div className="text-xs text-stone-500">
                            אמצעי תשלום:{' '}
                            <span className="text-stone-800 font-medium">
                              {booking.paymentMethod === 'credit_card'
                                ? `כרטיס אשראי (****${booking.cardLast4 || '----'})`
                                : booking.paymentMethod === 'google_pay'
                                ? 'Google Pay'
                                : booking.paymentMethod === 'voucher_miluim'
                                ? 'שובר מילואים / פייטר'
                                : 'תיאום טלפוני / ביט'}
                            </span>
                          </div>
                          {booking.selectedExtras.length > 0 && (
                            <div className="text-xs text-stone-600">
                              תוספות: <span className="text-stone-900">{booking.selectedExtras.join(' · ')}</span>
                            </div>
                          )}
                          {booking.guestNotes && (
                            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-stone-200 text-xs text-stone-700">
                              הערות אורח: {booking.guestNotes}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs text-stone-500">הערות פנימיות של הבעלים</label>
                          <input
                            type="text"
                            value={noteVal}
                            onChange={(e) =>
                              setOwnerNotesDraft((prev) => ({ ...prev, [booking.id]: e.target.value }))
                            }
                            placeholder="הערה פנימית (תאושר בעדכון)..."
                            className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                          />
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {booking.status !== 'confirmed' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleBookingAction(booking, 'confirmed')}
                              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>אשר הזמנה וחסום תאריכים ביומן</span>
                            </button>
                          )}
                          {booking.status !== 'cancelled' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleBookingAction(booking, 'cancelled')}
                              className="px-4 py-2 bg-white border border-stone-300 hover:bg-red-50 hover:border-red-300 hover:text-red-800 text-stone-700 text-xs sm:text-sm font-medium rounded-lg cursor-pointer"
                            >
                              בטל הזמנה ושחרר תאריכים
                            </button>
                          )}
                        </div>

                        {confirmDeleteId === booking.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-red-700">למחוק לצמיתות?</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteBookingRecord(booking.id);
                                setConfirmDeleteId(null);
                                showToast('ההזמנה נמחקה.');
                              }}
                              className="px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg cursor-pointer"
                            >
                              כן, מחק
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-3 py-1.5 border border-stone-200 text-xs rounded-lg cursor-pointer"
                            >
                              ביטול
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(booking.id)}
                            className="p-2 text-stone-400 hover:text-red-600 rounded-lg cursor-pointer"
                            title="מחק רשומה"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AVAILABILITY & DYNAMIC PRICING CALENDAR */}
        {activeTab === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-bold text-stone-900">
                  {HEBREW_MONTHS[calMonth]} {calYear}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalYear((y) => y - 1);
                        setCalMonth(11);
                      } else setCalMonth((m) => m - 1);
                    }}
                    className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalYear((y) => y + 1);
                        setCalMonth(0);
                      } else setCalMonth((m) => m + 1);
                    }}
                    className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                {HEBREW_WEEKDAYS.map((d) => (
                  <div key={d} className="text-xs font-medium text-stone-500 py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {monthCells.map((cell) => {
                  if (!cell.inCurrentMonth) {
                    return <div key={cell.dateStr} className="h-16 rounded-lg bg-stone-50/40" />;
                  }

                  const entry = availabilityMap[cell.dateStr];
                  const isSelected = selectedDates.includes(cell.dateStr);
                  const price = getNightPrice(cell.dateStr, siteContent, availabilityMap);

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => toggleDateSelection(cell.dateStr)}
                      className={`h-16 rounded-xl border p-1 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-[#8C6D46] border-[#8C6D46] bg-[#FAF6F0]'
                          : entry?.status === 'booked'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : entry?.status === 'blocked'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : entry?.status === 'custom_price'
                          ? 'bg-amber-50 border-amber-200 text-amber-950'
                          : 'bg-white border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <span className="font-mono-num text-sm font-semibold">{cell.dayNum}</span>
                      <span className="text-[10px] font-mono-num truncate max-w-full px-1">
                        {entry?.status === 'booked'
                          ? 'תפוס'
                          : entry?.status === 'blocked'
                          ? 'חסום'
                          : formatCurrency(price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Owner Calendar Action Controls */}
            <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <div>
                <h3 className="font-display text-xl font-bold text-stone-900">פעולות על תאריכים נבחרים</h3>
                <p className="text-xs text-stone-500 mt-1">
                  לחצו על תאריך אחד או יותר ביומן מימין, ולאחר מכן בחרו פעולה.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs">
                <span className="font-semibold text-stone-800">
                  נבחרו {selectedDates.length} תאריכים
                </span>
                {selectedDates.length > 0 && (
                  <div className="font-mono-num text-stone-600 mt-1 break-words">
                    {selectedDates.map(formatHebrewDate).join(', ')}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">תווית לחסימה (פנימי)</label>
                <input
                  type="text"
                  value={blockLabelInput}
                  onChange={(e) => setBlockLabelInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  disabled={calSaving}
                  onClick={() => handleApplyCalendarAction('block')}
                  className="w-full py-2.5 px-4 bg-red-700 hover:bg-red-800 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  חסום תאריכים (סגור להזמנות)
                </button>
                <button
                  type="button"
                  disabled={calSaving}
                  onClick={() => handleApplyCalendarAction('booked')}
                  className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  סמן כתפוס (הזמנה מאושרת)
                </button>
                <button
                  type="button"
                  disabled={calSaving}
                  onClick={() => handleApplyCalendarAction('clear')}
                  className="w-full py-2.5 px-4 bg-white border border-stone-300 hover:bg-stone-50 text-stone-800 text-sm font-medium rounded-lg cursor-pointer"
                >
                  שחרר לזמינות רגילה
                </button>
              </div>

              <div className="pt-4 border-t border-stone-200 space-y-2.5">
                <label className="block text-xs font-medium text-stone-700">
                  קבע תעריף לילה מיוחד לתאריכים הנבחרים (₪)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={100}
                    max={20000}
                    value={customPriceInput}
                    onChange={(e) => setCustomPriceInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                  />
                  <button
                    type="button"
                    disabled={calSaving}
                    onClick={() => handleApplyCalendarAction('custom_price')}
                    className="px-4 py-2 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    עדכן מחיר
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FULL CLIENT WEBSITE CMS */}
        {activeTab === 'cms' && (
          <div className="space-y-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-stone-900">עריכת כל התוכן באתר האורחים</h2>
                <p className="text-xs text-stone-500 mt-1">
                  כל שינוי שתשמרו כאן מתעדכן מיידית באתר של הלקוחות.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetCmsDraft}
                  className="px-4 py-2.5 border border-stone-200 text-stone-700 text-sm rounded-lg hover:bg-stone-50 cursor-pointer"
                >
                  בטל שינויים
                </button>
                <button
                  type="button"
                  disabled={cmsSaving}
                  onClick={handleSaveCms}
                  className="px-5 py-2.5 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{cmsSaving ? 'שומר...' : 'שמור ופרסם שינויים'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Hero & Story */}
              <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-stone-900 text-base border-b border-stone-100 pb-2">
                  כותרת ראשית וסיפור המקום
                </h3>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">כותרת ראשית (Hero)</label>
                  <input
                    type="text"
                    value={cmsDraft.heroTitle}
                    onChange={(e) => updateCms({ heroTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">טקסט תחת הכותרת</label>
                  <textarea
                    rows={3}
                    value={cmsDraft.heroSubtitle}
                    onChange={(e) => updateCms({ heroSubtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">טקסט כפתור ראשי</label>
                  <input
                    type="text"
                    value={cmsDraft.heroCtaText}
                    onChange={(e) => updateCms({ heroCtaText: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">כותרת אודות</label>
                  <input
                    type="text"
                    value={cmsDraft.aboutTitle}
                    onChange={(e) => updateCms({ aboutTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">תיאור המתחם</label>
                  <textarea
                    rows={4}
                    value={cmsDraft.aboutBody}
                    onChange={(e) => updateCms({ aboutBody: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
              </div>

              {/* Pricing, Hours & Contact */}
              <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-stone-900 text-base border-b border-stone-100 pb-2">
                  מחירון לילות, שעות ופרטי קשר
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">לילה אמצ״ש (₪)</label>
                    <input
                      type="number"
                      value={cmsDraft.midweekNight}
                      onChange={(e) => updateCms({ midweekNight: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">לילה סופ״ש (₪)</label>
                    <input
                      type="number"
                      value={cmsDraft.weekendNight}
                      onChange={(e) => updateCms({ weekendNight: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">חגים / מיוחד (₪)</label>
                    <input
                      type="number"
                      value={cmsDraft.holidayNight}
                      onChange={(e) => updateCms({ holidayNight: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">שעת כניסה</label>
                    <input
                      type="text"
                      value={cmsDraft.checkInTime}
                      onChange={(e) => updateCms({ checkInTime: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">שעת יציאה</label>
                    <input
                      type="text"
                      value={cmsDraft.checkOutTime}
                      onChange={(e) => updateCms({ checkOutTime: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">יציאה במוצאי שבת</label>
                  <input
                    type="text"
                    value={cmsDraft.shabbatCheckOut}
                    onChange={(e) => updateCms({ shabbatCheckOut: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">הערת שוברי מילואים ויולדת</label>
                  <input
                    type="text"
                    value={cmsDraft.vouchersNote}
                    onChange={(e) => updateCms({ vouchersNote: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">טלפון לתצוגה</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cmsDraft.phone}
                      onChange={(e) => updateCms({ phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">מספר וואטסאפ (972...)</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cmsDraft.whatsapp}
                      onChange={(e) => updateCms({ whatsapp: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num text-right"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">כתובת</label>
                    <input
                      type="text"
                      value={cmsDraft.address}
                      onChange={(e) => updateCms({ address: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">אינסטגרם</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cmsDraft.instagramHandle}
                      onChange={(e) => updateCms({ instagramHandle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm text-right"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">קישור Waze</label>
                    <input
                      type="url"
                      dir="ltr"
                      value={cmsDraft.wazeUrl}
                      onChange={(e) => updateCms({ wazeUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">קישור Google Maps</label>
                    <input
                      type="url"
                      dir="ltr"
                      value={cmsDraft.mapsUrl}
                      onChange={(e) => updateCms({ mapsUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-right"
                    />
                  </div>
                </div>
              </div>

              {/* Facilities List Editor */}
              <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-stone-900 text-base border-b border-stone-100 pb-2">
                  רשימת אבזור ומתקנים ({cmsDraft.facilities.length})
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFacilityText}
                    onChange={(e) => setNewFacilityText(e.target.value)}
                    placeholder="הוסף פריט אבזור חדש..."
                    className="flex-1 px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFacilityText.trim()) return;
                      updateCms({
                        facilities: [...cmsDraft.facilities, newFacilityText.trim()],
                      });
                      setNewFacilityText('');
                    }}
                    className="px-4 py-2 bg-stone-900 text-white text-sm rounded-lg cursor-pointer"
                  >
                    הוסף
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {cmsDraft.facilities.map((fac, idx) => (
                    <div key={`${idx}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={fac}
                        onChange={(e) => {
                          const next = [...cmsDraft.facilities];
                          next[idx] = e.target.value;
                          updateCms({ facilities: next });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateCms({
                            facilities: cmsDraft.facilities.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                        aria-label="הסר"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extras & Terms Editor */}
              <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-stone-900 text-base border-b border-stone-100 pb-2">
                  תוספות בתשלום ותקנון האירוח
                </h3>
                <div className="space-y-3">
                  {cmsDraft.extras.map((ex, idx) => (
                    <div key={ex.id} className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={ex.title}
                          onChange={(e) => {
                            const next = [...cmsDraft.extras];
                            next[idx] = { ...ex, title: e.target.value };
                            updateCms({ extras: next });
                          }}
                          className="px-2.5 py-1.5 rounded border border-stone-300 bg-white text-sm font-medium"
                        />
                        <input
                          type="number"
                          value={ex.estimatedCost}
                          onChange={(e) => {
                            const next = [...cmsDraft.extras];
                            next[idx] = { ...ex, estimatedCost: Number(e.target.value) };
                            updateCms({ extras: next });
                          }}
                          className="px-2.5 py-1.5 rounded border border-stone-300 bg-white text-sm font-mono-num"
                        />
                      </div>
                      <input
                        type="text"
                        value={ex.priceLabel}
                        onChange={(e) => {
                          const next = [...cmsDraft.extras];
                          next[idx] = { ...ex, priceLabel: e.target.value };
                          updateCms({ extras: next });
                        }}
                        placeholder="תווית מחיר"
                        className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">תקנון האירוח המלא</label>
                  <textarea
                    rows={6}
                    value={cmsDraft.termsText}
                    onChange={(e) => updateCms({ termsText: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs leading-relaxed"
                  />
                </div>
              </div>

              {/* Shomron Attractions Editor */}
              <div className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-stone-900 text-base border-b border-stone-100 pb-2">
                  מגלים את השומרון — אטרקציות, מסעדות ויקבים
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cmsDraft.attractions.map((group, idx) => (
                    <div key={group.id} className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={group.category}
                          onChange={(e) => {
                            const next = [...cmsDraft.attractions];
                            next[idx] = { ...group, category: e.target.value };
                            updateCms({ attractions: next });
                          }}
                          className="px-2.5 py-1.5 rounded border border-stone-300 bg-white text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={group.title}
                          onChange={(e) => {
                            const next = [...cmsDraft.attractions];
                            next[idx] = { ...group, title: e.target.value };
                            updateCms({ attractions: next });
                          }}
                          className="px-2.5 py-1.5 rounded border border-stone-300 bg-white text-xs font-semibold"
                        />
                      </div>
                      <label className="block text-[11px] text-stone-500">מקומות (שורה לכל המלצה)</label>
                      <textarea
                        rows={4}
                        value={group.items.join('\n')}
                        onChange={(e) => {
                          const next = [...cmsDraft.attractions];
                          next[idx] = {
                            ...group,
                            items: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                          };
                          updateCms({ attractions: next });
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* FAQs Editor */}
              <div className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <h3 className="font-bold text-stone-900 text-base">שאלות נפוצות ({cmsDraft.faqs.length})</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateCms({
                        faqs: [
                          ...cmsDraft.faqs,
                          { id: `faq-${Date.now()}`, question: 'שאלה חדשה', answer: 'תשובה...' },
                        ],
                      })
                    }
                    className="px-3 py-1.5 bg-stone-900 text-white text-xs rounded-lg cursor-pointer"
                  >
                    + הוסף שאלה
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cmsDraft.faqs.map((faq, idx) => (
                    <div key={faq.id} className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => {
                            const next = [...cmsDraft.faqs];
                            next[idx] = { ...faq, question: e.target.value };
                            updateCms({ faqs: next });
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 bg-white text-sm font-medium"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCms({
                              faqs: cmsDraft.faqs.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => {
                          const next = [...cmsDraft.faqs];
                          next[idx] = { ...faq, answer: e.target.value };
                          updateCms({ faqs: next });
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: REVIEWS MODERATION & ADMIN PERMISSIONS */}
        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Reviews Moderation */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-xl font-bold text-stone-900">הוספת המלצה חדשה (מוואטסאפ / אורחים)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newRevName}
                    onChange={(e) => setNewRevName(e.target.value)}
                    placeholder="שם הזוג"
                    className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                  <input
                    type="text"
                    value={newRevDate}
                    onChange={(e) => setNewRevDate(e.target.value)}
                    placeholder="חודש ושנה"
                    className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                  <input
                    type="text"
                    value={newRevHighlight}
                    onChange={(e) => setNewRevHighlight(e.target.value)}
                    placeholder="כותרת קצרה"
                    className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newRevQuote}
                  onChange={(e) => setNewRevQuote(e.target.value)}
                  placeholder="תוכן ההמלצה..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddOwnerReview}
                  className="px-4 py-2 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  הוסף ופרסם באתר
                </button>
              </div>

              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-stone-900 text-sm">{rev.authorName}</span>
                        <span className="text-xs text-stone-500">· {rev.stayDateLabel}</span>
                        <span className="inline-flex items-center gap-0.5 text-[#8C6D46]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span className="font-mono-num text-xs">{rev.rating}</span>
                        </span>
                      </div>

                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded border ${
                          rev.approved
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {rev.approved ? 'מפורסמת באתר' : 'ממתינה לאישור'}
                      </span>
                    </div>

                    <p className="text-sm text-stone-700">״{rev.quote}״</p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleReviewApproval(rev.id, !rev.approved);
                          showToast(rev.approved ? 'ההמלצה הוסתרה מהאתר.' : 'ההמלצה אושרה ופורסמה!');
                        }}
                        className="px-3 py-1.5 border border-stone-200 hover:bg-stone-50 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {rev.approved ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{rev.approved ? 'הסתר מהאתר' : 'אשר לפרסום'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteReview(rev.id);
                          showToast('ההמלצה נמחקה.');
                        }}
                        className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Co-Owners / Admin Permissions */}
            <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-stone-900">הרשאות בעלי הצימר</h3>
                <p className="text-xs text-stone-500">
                  המנהל הראשי ({BOOTSTRAPPED_ADMIN_EMAIL}) מורשה תמיד. ניתן להוסיף שותפים נוספים באמצעות מזהה ה-UID שלהם.
                </p>
              </div>

              <div className="space-y-2.5">
                <input
                  type="text"
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="UID של המשתמש מ-Google"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                />
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="אימייל של השותף/ה"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="שם מלא"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddCoOwner}
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>הוסף מנהל מורשה</span>
                </button>
              </div>

              <div className="pt-3 border-t border-stone-200 space-y-2">
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-stone-900">בעלים ראשי</div>
                    <div className="font-mono-num text-stone-600">{BOOTSTRAPPED_ADMIN_EMAIL}</div>
                  </div>
                  <span className="text-[#8C6D46] font-medium">קבוע</span>
                </div>

                {admins.map((adm) => (
                  <div
                    key={adm.id}
                    className="p-3 rounded-xl bg-white border border-stone-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-stone-900">{adm.displayName}</div>
                      <div className="font-mono-num text-stone-600">{adm.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAdminUser(adm.id)}
                      className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Booking Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-stone-900">הוספת הזמנה ידנית מאושרת</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="שם האורח *"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="tel"
                value={manualPhone}
                onChange={(e) => setManualPhone(e.target.value)}
                placeholder="טלפון *"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-600 mb-1">כניסה</label>
                  <input
                    type="date"
                    value={manualCheckIn}
                    onChange={(e) => setManualCheckIn(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-600 mb-1">יציאה</label>
                  <input
                    type="date"
                    value={manualCheckOut}
                    onChange={(e) => setManualCheckOut(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">מחיר כולל (₪)</label>
                <input
                  type="number"
                  value={manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                />
              </div>
              <textarea
                rows={2}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="הערות (שובר / בקשות)"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="px-4 py-2.5 border border-stone-200 rounded-xl text-sm cursor-pointer"
              >
                ביטול
              </button>
              <button
                type="button"
                disabled={manualSaving}
                onClick={handleSaveManualBooking}
                className="flex-1 py-2.5 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-xl cursor-pointer"
              >
                {manualSaving ? 'שומר...' : 'שמור וחסום תאריכים'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
