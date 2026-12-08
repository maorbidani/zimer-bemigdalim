import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowDown, MessageCircle, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BookingStudio } from './components/BookingStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GalleryShowcase } from './components/GalleryShowcase';
import { GuestExperiences } from './components/GuestExperiences';
import { Navbar } from './components/Navbar';
import { OwnerPortal } from './components/OwnerPortal';
import { DEFAULT_AVAILABILITY, DEFAULT_REVIEWS, DEFAULT_SITE_CONTENT, VILLA_IMAGES, VILLA_TOUR_VIDEO } from './data/defaults';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL } from './firebase';
import {
  checkIsUserAdminDoc,
  subscribeAdmins,
  subscribeAllReviewsAdmin,
  subscribeAvailability,
  subscribeBookingsAdmin,
  subscribePublicReviews,
  subscribeSiteContent,
} from './services/firestoreService';
import { AdminUserRecord, AvailabilityDay, BookingRecord, GuestReview, SiteContent } from './types';

function isOwnerRoute(): boolean {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  return hash === '#admin' || hash === '#owner' || path === '/admin' || path === '/owner';
}

function MainApp() {
  const [viewMode, setViewMode] = useState<'guest' | 'owner'>(() =>
    isOwnerRoute() ? 'owner' : 'guest'
  );

  useEffect(() => {
    const syncRoute = () => {
      setViewMode(isOwnerRoute() ? 'owner' : 'guest');
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Public live data
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [hasRemoteSiteContent, setHasRemoteSiteContent] = useState(false);
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, AvailabilityDay>>(DEFAULT_AVAILABILITY);
  const [hasRemoteAvailability, setHasRemoteAvailability] = useState(false);
  const [publicReviews, setPublicReviews] = useState<GuestReview[]>(DEFAULT_REVIEWS);

  // Admin live data
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [allReviews, setAllReviews] = useState<GuestReview[]>(DEFAULT_REVIEWS);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);

  // Guest booking selected extras
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);

  // Hero video playback controls
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [videoPaused, setVideoPaused] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);

  const toggleVideoPlay = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setVideoPaused(false);
    } else {
      el.pause();
      setVideoPaused(true);
    }
  };

  const toggleVideoMute = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setVideoMuted(el.muted);
  };

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.emailVerified) {
        if (currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
          setIsAdmin(true);
        } else {
          const docAdmin = await checkIsUserAdminDoc(currentUser.uid);
          setIsAdmin(docAdmin);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public Firestore subscriptions
  useEffect(() => {
    const unsubContent = subscribeSiteContent((data, exists) => {
      setSiteContent(data);
      setHasRemoteSiteContent(exists);
    });
    const unsubAvail = subscribeAvailability((map, exists) => {
      setAvailabilityMap(map);
      setHasRemoteAvailability(exists);
    });
    const unsubReviews = subscribePublicReviews((list) => {
      setPublicReviews(list);
    });
    return () => {
      unsubContent();
      unsubAvail();
      unsubReviews();
    };
  }, []);

  // Admin-only Firestore subscriptions (strictly gated on authReady && isAdmin)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setBookings([]);
      setAdmins([]);
      return;
    }
    const unsubBookings = subscribeBookingsAdmin(true, setBookings);
    const unsubAllReviews = subscribeAllReviewsAdmin(true, setAllReviews);
    const unsubAdmins = subscribeAdmins(true, setAdmins);
    return () => {
      unsubBookings();
      unsubAllReviews();
      unsubAdmins();
    };
  }, [authReady, isAdmin]);

  const scrollToBooking = () => {
    const el = document.getElementById('booking');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleExtra = (id: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectExtraAndBook = (extraId: string) => {
    setSelectedExtraIds((prev) => (prev.includes(extraId) ? prev : [...prev, extraId]));
    scrollToBooking();
  };

  const exitOwnerPortal = () => {
    if (window.location.pathname.toLowerCase() === '/admin' || window.location.pathname.toLowerCase() === '/owner') {
      window.history.replaceState(null, '', '/');
    }
    window.location.hash = '';
    setViewMode('guest');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (viewMode === 'owner') {
    return (
      <OwnerPortal
        user={user}
        authReady={authReady}
        isAdmin={isAdmin}
        siteContent={siteContent}
        hasRemoteSiteContent={hasRemoteSiteContent}
        availabilityMap={availabilityMap}
        hasRemoteAvailability={hasRemoteAvailability}
        bookings={bookings}
        reviews={allReviews}
        admins={admins}
        onExitPortal={exitOwnerPortal}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen bg-[#FAF8F5] text-stone-900" dir="rtl">
      <Navbar onBookClick={scrollToBooking} />

      <main>
        {/* ARCHITECTURAL HERO SECTION WITH LIVE WALKTHROUGH VIDEO */}
        <section className="relative min-h-[82vh] flex items-center overflow-hidden bg-stone-950">
          <img
            src={VILLA_IMAGES.hero}
            alt="הצימר במגדלים — בריכה פרטית מחוממת מול נופי השומרון"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div
            className="absolute inset-0 bg-gradient-to-l from-stone-950/90 via-stone-950/75 to-stone-950/55"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E4CFAF]">
                יישוב מגדלים בשומרון · רגעים של להתאהב מחדש
              </p>
              <h1
                className="font-display font-bold text-white leading-[1.1]"
                style={{ fontSize: 'clamp(2.4rem, 4.8vw, 4.25rem)' }}
              >
                {siteContent.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-stone-200 leading-relaxed max-w-xl">
                {siteContent.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={scrollToBooking}
                  className="px-6 py-3.5 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm sm:text-base font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  {siteContent.heroCtaText}
                </button>
                <a
                  href="#spaces"
                  className="inline-flex items-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/20 text-white text-sm sm:text-base font-medium rounded-xl backdrop-blur-sm border border-white/20 transition-colors whitespace-nowrap"
                >
                  <span>תמונות אמיתיות של המקום</span>
                  <ArrowDown className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Real Villa Walkthrough Looping Motion Reel */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[290px] sm:max-w-[325px] aspect-[9/16] rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-stone-900">
                <video
                  ref={heroVideoRef}
                  src={VILLA_TOUR_VIDEO}
                  poster={VILLA_IMAGES.hero}
                  autoPlay
                  loop
                  muted={videoMuted}
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-stone-950/80 via-stone-950/25 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-white/95 drop-shadow-sm">
                    סיור חי במתחם
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleVideoPlay}
                      aria-label={videoPaused ? 'נגן סרטון' : 'השהה סרטון'}
                      className="p-2 rounded-lg bg-stone-950/65 hover:bg-stone-950/90 text-white border border-white/15 backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      {videoPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleVideoMute}
                      aria-label={videoMuted ? 'הפעל שמע' : 'השתק שמע'}
                      className="p-2 rounded-lg bg-stone-950/65 hover:bg-stone-950/90 text-white border border-white/15 backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      {videoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FULL-WIDTH ARCHITECTURAL FACT STRIP */}
        <section className="bg-white border-b border-stone-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 lg:divide-x lg:divide-x-reverse divide-stone-200">
            <div className="lg:pl-6">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-stone-900">500 מ״ר</div>
              <div className="text-xs sm:text-sm text-stone-600 mt-0.5">מתחם בוטיק מגודר בפרטיות מלאה</div>
            </div>
            <div className="lg:px-6 pt-3 sm:pt-0">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-stone-900">34°C · גג חשמלי</div>
              <div className="text-xs sm:text-sm text-stone-600 mt-0.5">בריכה מחוממת נפתחת לשמיים או מקורה</div>
            </div>
            <div className="lg:px-6 pt-3 sm:pt-0">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-stone-900">40–45 דק׳</div>
              <div className="text-xs sm:text-sm text-stone-600 mt-0.5">מירושלים ומתל אביב מול הר הסרטבה</div>
            </div>
            <div className="lg:pr-6 pt-3 sm:pt-0">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#8C6D46]">זוגות בלבד</div>
              <div className="text-xs sm:text-sm text-stone-600 mt-0.5">מתאים לשומרי כשרות וצניעות</div>
            </div>
          </div>
        </section>

        {/* ARCHITECTURAL SPACES GALLERY */}
        <GalleryShowcase />

        {/* INTERACTIVE BOOKING STUDIO */}
        <BookingStudio
          siteContent={siteContent}
          availabilityMap={availabilityMap}
          selectedExtraIds={selectedExtraIds}
          onToggleExtra={toggleExtra}
        />

        {/* AMENITIES, EXTRAS, REVIEWS, SHOMRON, FAQ & FOOTER */}
        <GuestExperiences
          siteContent={siteContent}
          reviews={publicReviews}
          selectedExtraIds={selectedExtraIds}
          onSelectExtraAndBook={selectExtraAndBook}
        />
      </main>

      {/* Subtle Floating WhatsApp Action (Single compact button, well within mobile sticky budget) */}
      <a
        href={`https://wa.me/${siteContent.whatsapp.replace(/\D/g, '')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="צ׳אט מהיר בוואטסאפ"
        className="fixed bottom-5 left-5 z-30 w-12 h-12 rounded-full bg-[#8C6D46] hover:bg-[#725736] text-white shadow-md flex items-center justify-center transition-transform hover:scale-105"
      >
        <MessageCircle className="w-5 h-5" />
      </a>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
