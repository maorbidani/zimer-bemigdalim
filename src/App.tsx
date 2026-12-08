import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowDown, Maximize2, MessageCircle, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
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

  // Hero video playback & cinema modal controls
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [videoPaused, setVideoPaused] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [cinemaOpen, setCinemaOpen] = useState(false);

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

  useEffect(() => {
    if (!cinemaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCinemaOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cinemaOpen]);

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
        {/* LUMINOUS ARCHITECTURAL HERO WITH FULL-BLEED MOBILE LIVE VIDEO & DESKTOP SHOWCASE */}
        <section className="relative min-h-[88svh] lg:min-h-[90vh] flex items-end lg:items-center overflow-hidden bg-stone-950">
          {/* Desktop Background: Bright Sunlit Villa Panorama with Directional Scrim */}
          <img
            src={VILLA_IMAGES.poolLoungers}
            alt="הצימר במגדלים — בריכה פרטית מחוממת מול נופי השומרון"
            referrerPolicy="no-referrer"
            className="hidden lg:block absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="hidden lg:block absolute inset-0 bg-gradient-to-l from-[#110F0D]/90 via-[#110F0D]/55 to-[#110F0D]/15"
            aria-hidden="true"
          />

          {/* Mobile Full-Bleed Background: Live 9:16 Walkthrough Video Playing Edge-to-Edge */}
          <video
            src={VILLA_TOUR_VIDEO}
            poster={VILLA_IMAGES.hero}
            autoPlay
            loop
            muted={videoMuted}
            playsInline
            preload="metadata"
            className="lg:hidden absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="lg:hidden absolute inset-0 bg-[linear-gradient(to_top,#0F0D0B_0%,rgba(15,13,11,0.88)_30%,rgba(15,13,11,0.32)_54%,rgba(15,13,11,0.22)_100%)]"
            aria-hidden="true"
          />

          {/* Mobile Floating Video Sound/Cinema Controls (Top Left under Navbar) */}
          <div className="lg:hidden absolute top-20 left-4 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleVideoMute}
              aria-label={videoMuted ? 'הפעל שמע' : 'השתק שמע'}
              className="p-2.5 rounded-full bg-stone-950/55 hover:bg-stone-950/80 text-white border border-white/20 backdrop-blur-md transition-colors cursor-pointer"
            >
              {videoMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setCinemaOpen(true)}
              aria-label="הגדל סרטון למסך מלא"
              className="p-2.5 rounded-full bg-stone-950/55 hover:bg-[#C6A273] hover:text-stone-950 text-white border border-white/20 backdrop-blur-md transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-28 pb-10 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center text-right">
            {/* Editorial Value Proposition */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-4 sm:space-y-6"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-[#E4CFAF]">
                <span>יישוב מגדלים בשומרון</span>
                <span aria-hidden="true">·</span>
                <span>500 מ״ר פרטיים לזוגות בלבד</span>
              </div>

              <h1
                className="font-display font-bold text-white leading-[1.08] tracking-tight"
                style={{ fontSize: 'clamp(2.35rem, 5vw, 4.5rem)' }}
              >
                {siteContent.heroTitle}
              </h1>

              <p className="text-sm sm:text-lg lg:text-xl text-stone-100 leading-relaxed max-w-xl font-normal">
                {siteContent.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToBooking}
                  className="px-6 py-3.5 bg-[#C6A273] hover:bg-[#B28D5E] text-stone-950 text-sm sm:text-base font-semibold rounded-xl transition-all shadow-[0_8px_28px_rgba(0,0,0,0.35)] cursor-pointer whitespace-nowrap"
                >
                  {siteContent.heroCtaText}
                </button>
                <a
                  href="#spaces"
                  className="inline-flex items-center gap-2 px-5 py-3.5 bg-stone-950/50 hover:bg-stone-950/75 text-white text-sm sm:text-base font-medium rounded-xl backdrop-blur-md border border-white/25 transition-colors whitespace-nowrap"
                >
                  <span>גלריית המתחם</span>
                  <ArrowDown className="w-4 h-4 text-[#E4CFAF]" />
                </a>
              </div>
            </motion.div>

            {/* Desktop Portrait Walkthrough Video Frame */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="hidden lg:flex lg:col-span-5 justify-end"
            >
              <div className="relative w-full max-w-[325px] aspect-[9/16] rounded-3xl overflow-hidden border border-[#C6A273]/45 shadow-[0_28px_70px_rgba(0,0,0,0.6)] bg-stone-900">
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
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-stone-950/90 via-stone-950/30 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-4 inset-x-4 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#E4CFAF] drop-shadow-sm">
                    סיור חי במתחם
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleVideoPlay}
                      aria-label={videoPaused ? 'נגן סרטון' : 'השהה סרטון'}
                      className="p-2 rounded-lg bg-stone-950/70 hover:bg-stone-950 text-white border border-white/15 backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      {videoPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleVideoMute}
                      aria-label={videoMuted ? 'הפעל שמע' : 'השתק שמע'}
                      className="p-2 rounded-lg bg-stone-950/70 hover:bg-stone-950 text-white border border-white/15 backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      {videoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCinemaOpen(true)}
                      aria-label="הגדל סרטון למסך מלא"
                      className="p-2 rounded-lg bg-stone-950/70 hover:bg-[#C6A273] hover:text-stone-950 text-white border border-white/15 backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* FULL-WIDTH OBSIDIAN ARCHITECTURAL FACT STRIP */}
        <section className="bg-[#191613] text-stone-100 border-y border-stone-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 lg:divide-x lg:divide-x-reverse divide-stone-800">
            <div className="lg:pl-6">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-white">500 מ״ר</div>
              <div className="text-xs sm:text-sm text-stone-400 mt-1">מתחם בוטיק מגודר בפרטיות מלאה</div>
            </div>
            <div className="lg:px-6 pt-3 sm:pt-0">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#E4CFAF]">34°C · גג חשמלי</div>
              <div className="text-xs sm:text-sm text-stone-400 mt-1">בריכה מחוממת נפתחת לשמיים או מקורה</div>
            </div>
            <div className="lg:px-6 pt-3 sm:pt-0">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-white">40–45 דק׳</div>
              <div className="text-xs sm:text-sm text-stone-400 mt-1">מירושלים ומתל אביב מול הר הסרטבה</div>
            </div>
            <div className="lg:pr-6 pt-3 sm:pt-0">
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#E4CFAF]">זוגות בלבד</div>
              <div className="text-xs sm:text-sm text-stone-400 mt-1">מותאם במלואו לשומרי כשרות וצניעות</div>
            </div>
          </div>
        </section>

        {/* ARCHITECTURAL BENTO GALLERY & INTERACTIVE ROOF EXPERIENCE */}
        <GalleryShowcase onOpenCinemaTour={() => setCinemaOpen(true)} />

        {/* INTERACTIVE BOOKING STUDIO */}
        <BookingStudio
          siteContent={siteContent}
          availabilityMap={availabilityMap}
          selectedExtraIds={selectedExtraIds}
          onToggleExtra={toggleExtra}
        />

        {/* AMENITIES, DARK OBSIDIAN EXTRAS, REVIEWS, SHOMRON, FAQ & FOOTER */}
        <GuestExperiences
          siteContent={siteContent}
          reviews={publicReviews}
          selectedExtraIds={selectedExtraIds}
          onSelectExtraAndBook={selectExtraAndBook}
        />
      </main>

      {/* Fullscreen Cinema Video Modal */}
      {cinemaOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="סיור וידאו מלא בצימר במגדלים"
        >
          <button
            type="button"
            onClick={() => setCinemaOpen(false)}
            className="absolute top-5 left-5 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="סגור סרטון"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="w-full max-w-[380px] aspect-[9/16] rounded-3xl overflow-hidden border border-[#C6A273]/35 bg-black shadow-2xl">
            <video
              src={VILLA_TOUR_VIDEO}
              poster={VILLA_IMAGES.hero}
              autoPlay
              loop
              controls
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Subtle Floating WhatsApp Action */}
      <a
        href={`https://wa.me/${siteContent.whatsapp.replace(/\D/g, '')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="צ׳אט מהיר בוואטסאפ"
        className="fixed bottom-5 left-5 z-30 w-12 h-12 rounded-full bg-[#8C6D46] hover:bg-[#725736] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
      >
        <MessageCircle className="w-5 h-5" />
      </a>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <MainApp />
      </ErrorBoundary>
    </MotionConfig>
  );
}
