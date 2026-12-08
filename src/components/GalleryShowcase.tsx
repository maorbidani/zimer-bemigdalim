import { ChevronLeft, ChevronRight, CloudRain, Expand, Play, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { VILLA_IMAGES } from '../data/defaults';

interface SpaceItem {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  aspectLabel: string;
}

const SPACES: SpaceItem[] = [
  {
    id: 'pool',
    tabLabel: 'הבריכה והנוף',
    title: 'בריכה פרטית מחוממת מול נופי השומרון',
    subtitle: 'גג חשמלי נפתח · זכוכיות פנורמיות · פרטיות מלאה',
    description:
      'חם? קר? גשם? בלחיצת כפתור הגג החשמלי נפתח אל השמיים או נסגר למתחם מקורה ומחומם ב-34 מעלות, עם קירות זכוכית שקופים הצופים אל המרחבים הפתוחים.',
    image: VILLA_IMAGES.pool,
    aspectLabel: 'מתחם הבריכה והגג החשמלי',
  },
  {
    id: 'loungers',
    tabLabel: 'פינת השיזוף',
    title: 'מיטות שיזוף ופרגולה לבנה צופה לנוף',
    subtitle: 'בוגנוויליה צבעונית · דק מרוצף · פינת קפה',
    description:
      'לצד הבריכה ממתינות לכם כורסאות שיזוף נוחות ושולחן קפה מול הבריזה השומרונית, בתוך חצר מגודרת וסגורה המעניקה צניעות ופרטיות ללא פשרות.',
    image: VILLA_IMAGES.poolLoungers,
    aspectLabel: 'פינת השיזוף לצד הבריכה',
  },
  {
    id: 'bedroom',
    tabLabel: 'סוויטת השינה',
    title: 'חדר שינה מעוצב בעץ אלון ותאורה רכה',
    subtitle: 'מחיצת סרגלי עץ · גופי ראטן · טלוויזיה חכמה',
    description:
      'סוויטה מרווחת ומוארת עם מיטה זוגית מפנקת, מנורות ראטן חמימות, פינת ישיבה זוגית, וילונות נשפכים ויציאה ישירה אל מרפסת הבריכה.',
    image: VILLA_IMAGES.bedroom,
    aspectLabel: 'סוויטת השינה המרכזית',
  },
  {
    id: 'kitchen',
    tabLabel: 'המטבח והבר',
    title: 'מטבח בוטיק מאובזר וכשר למהדרין',
    subtitle: 'שולחן בר מעץ אלון · מקרר גדול · פינת קפה',
    description:
      'מטבח מודרני נקי הכולל ידיות עץ חמות, ברז שחור מעוצב, מקרר מרווח, כלי אוכל טבולים, מכונת אספרסו ושולחן בר זוגי מול הסוויטה.',
    image: VILLA_IMAGES.kitchen,
    aspectLabel: 'המטבח המרכזי',
  },
  {
    id: 'jacuzzi',
    tabLabel: 'הג׳קוזי והספא',
    title: 'ג׳קוזי ספא זוגי מובנה וחדר רחצה מעוצב',
    subtitle: 'ברזי פליז מוברש · מראה מרחפת · מגבות רכות',
    description:
      'מתחם ספא מרגיע באבן בהירה עם ג׳קוזי זוגי מפנק, כיור אבן מרחף, תאורה שקועה וחלונות אור טבעי בפרטיות מלאה.',
    image: VILLA_IMAGES.spa,
    aspectLabel: 'ג׳קוזי הספא וחדר הרחצה',
  },
  {
    id: 'shower',
    tabLabel: 'מקלחת הגשם',
    title: 'מקלחת גשם זוגית עם שני ראשי פליז',
    subtitle: 'חיפוי אריחי תכלת · מקלחון זכוכית · חלוקים רכים',
    description:
      'מקלחון זכוכית רחב ידיים המצויד בשני ראשי גשם זוגיים מוזהבים לחוויית ספא שלמה, לצד חלוקים מפנקים ומגבות איכותיות.',
    image: VILLA_IMAGES.shower,
    aspectLabel: 'מקלחת הגשם הזוגית',
  },
  {
    id: 'terrace',
    tabLabel: 'המרפסת והמנגל',
    title: 'חצר אבן מרוצפת עם עמדת מנגל גז בנויה',
    subtitle: 'פינת אוכל חיצונית · גדר פרטיות גבוהה · צמחייה מטופחת',
    description:
      'מתחם חוץ מרווח המוקף גדרות פרטיות גבוהות, פינת ישיבה זוגית בחוץ, אדניות אבן ירושלמית ועמדת מנגל גז מאובזרת עם כיור חיצוני.',
    image: VILLA_IMAGES.terrace,
    aspectLabel: 'המרפסת והמטבח החיצוני',
  },
];

interface GalleryShowcaseProps {
  onOpenCinemaTour?: () => void;
}

export function GalleryShowcase({ onOpenCinemaTour }: GalleryShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [roofMode, setRoofMode] = useState<'open' | 'closed'>('open');

  const activeSpace = SPACES[activeIndex];

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') setActiveIndex((prev) => (prev + 1) % SPACES.length);
      if (e.key === 'ArrowRight') setActiveIndex((prev) => (prev - 1 + SPACES.length) % SPACES.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const jumpToSpace = (id: string) => {
    const idx = SPACES.findIndex((s) => s.id === id);
    if (idx >= 0) {
      setActiveIndex(idx);
      const el = document.getElementById('space-inspector');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section id="spaces" className="py-14 lg:py-24 space-y-14 lg:space-y-20">
      {/* PART 1: EDITORIAL BENTO PHOTO COLLAGE */}
      <div className="px-4 sm:px-8 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8 lg:mb-10"
        >
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#8C6D46]">
              תמונות אמיתיות מתוך הסרטון · ללא פילטרים
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-stone-900 leading-tight">
              הצצה מקרוב לכל פינה בסוויטה ובחצר
            </h2>
          </div>

          {onOpenCinemaTour && (
            <button
              type="button"
              onClick={onOpenCinemaTour}
              className="inline-flex items-center gap-2.5 px-5 py-3 bg-stone-900 hover:bg-stone-800 text-white text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
            >
              <Play className="w-4 h-4 text-[#E4CFAF] fill-current" />
              <span>סיור וידאו מלא במסך גדול</span>
            </button>
          )}
        </motion.div>

        {/* Asymmetric 12-Col Bento Photo Mosaic */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 lg:gap-5">
          {/* Dominant Feature Photo */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => jumpToSpace('pool')}
            className="md:col-span-6 relative group rounded-2xl overflow-hidden bg-stone-900 aspect-[12/10] md:aspect-auto md:min-h-[480px] text-right cursor-pointer"
          >
            <img
              src={VILLA_IMAGES.poolLoungers}
              alt="הבריכה הפרטית ופינת השיזוף"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/15 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-5 right-5 left-5 flex items-end justify-between gap-4">
              <div>
                <span className="text-xs text-[#E4CFAF] block mb-1">מתחם חוץ ומים</span>
                <span className="font-display text-2xl sm:text-3xl font-bold text-white">
                  הבריכה המחוממת ומיטות השיזוף
                </span>
              </div>
              <span className="p-2.5 rounded-full bg-white/15 text-white backdrop-blur-sm opacity-90 group-hover:bg-[#C6A273] group-hover:text-stone-950 transition-colors shrink-0">
                <Expand className="w-4 h-4" />
              </span>
            </div>
          </motion.button>

          {/* 4-Tile Companion Grid */}
          <div className="md:col-span-6 grid grid-cols-2 gap-4 lg:gap-5">
            {[
              {
                id: 'bedroom',
                label: 'לינה ועיצוב',
                title: 'סוויטת האלון',
                img: VILLA_IMAGES.bedroom,
              },
              {
                id: 'jacuzzi',
                label: 'רוגע ופינוק',
                title: 'ג׳קוזי ספא זוגי',
                img: VILLA_IMAGES.spa,
              },
              {
                id: 'shower',
                label: 'חדר הרחצה',
                title: 'מקלחת גשם כפולה',
                img: VILLA_IMAGES.shower,
              },
              {
                id: 'terrace',
                label: 'אירוח חיצוני',
                title: 'המרפסת ועמדת המנגל',
                img: VILLA_IMAGES.terrace,
              },
            ].map((tile, idx) => (
              <motion.button
                key={tile.id}
                type="button"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.45, delay: 0.06 * idx, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => jumpToSpace(tile.id)}
                className="relative group rounded-2xl overflow-hidden bg-stone-900 aspect-[12/11] text-right cursor-pointer"
              >
                <img
                  src={tile.img}
                  alt={tile.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/15 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-3.5 right-4 left-4">
                  <span className="text-[11px] text-[#E4CFAF] block">{tile.label}</span>
                  <span className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                    {tile.title}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* PART 2: INTERACTIVE OBSIDIAN EXPERIENCE — RETRACTABLE ELECTRIC ROOF */}
      <div className="bg-[#141210] text-stone-100 border-y border-stone-800/80 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-[#C6A273]">
                מערכת הצללה וקירוי חכמה · 365 ימים בשנה
              </p>
              <h3 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                שמש פתוחה ביום, ספא מחומם ומקורה בכל מזג אוויר
              </h3>
              <p className="text-stone-300 text-base leading-relaxed">
                בלחיצת כפתור אחת הגג החשמלי מעל הבריכה נפתח אל אוויר ההרים והשמיים — או נסגר לאולם בריכה פרטי ומחומם ב-34 מעלות עם קירות זכוכית פנורמיים.
              </p>
            </div>

            {/* Interactive State Switcher */}
            <div className="inline-flex p-1 bg-white/5 border border-white/10 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setRoofMode('open')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  roofMode === 'open'
                    ? 'bg-[#C6A273] text-stone-950 font-semibold shadow-sm'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>מצב פתוח לשמיים</span>
              </button>
              <button
                type="button"
                onClick={() => setRoofMode('closed')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  roofMode === 'closed'
                    ? 'bg-[#C6A273] text-stone-950 font-semibold shadow-sm'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <CloudRain className="w-4 h-4" />
                <span>מקורה ומחומם 34°C</span>
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-6">
              <div>
                <div className="font-mono-num text-xl font-bold text-[#E4CFAF]">
                  {roofMode === 'open' ? 'אוויר הרים פתוח' : '34°C קבוע'}
                </div>
                <div className="text-xs text-stone-400 mt-1">
                  {roofMode === 'open' ? 'בריזה טבעית ושמש שומרונית' : 'מים חמימים גם בגשם ובלילה'}
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-bold text-white">100% צניעות</div>
                <div className="text-xs text-stone-400 mt-1">חצר סגורה ומוגנת ללא שדה ראייה חיצוני</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/15 bg-stone-900 aspect-[12/10] max-h-[460px]">
            <AnimatePresence mode="wait">
              <motion.img
                key={roofMode}
                src={roofMode === 'open' ? VILLA_IMAGES.pool : VILLA_IMAGES.curtainsPool}
                alt={
                  roofMode === 'open'
                    ? 'בריכה עם גג חשמלי פתוח מול הרי השומרון'
                    : 'מבט מבעד לווילונות הסוויטה אל הבריכה המקורה'
                }
                referrerPolicy="no-referrer"
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-stone-950/75 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-4 right-5 text-xs text-stone-200">
              {roofMode === 'open'
                ? 'גג נפתח מלא מעל הבריכה · קירות הזכוכית פתוחים למרפסת'
                : 'גישה ישירה מתוך הסוויטה הממוזגת אל הבריכה המחוממת'}
            </div>
          </div>
        </div>
      </div>

      {/* PART 3: DETAILED INTERACTIVE SPACE INSPECTOR */}
      <div id="space-inspector" className="px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-wide text-[#8C6D46]">סיור חדר-אחר-חדר</p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              בחרו אזור במתחם לצפייה מפורטת
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2EFE9] border border-stone-200 rounded-xl">
            {SPACES.map((space, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={space.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {space.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 relative group rounded-2xl overflow-hidden border border-stone-200 bg-[#F2EFE9] min-h-[340px] sm:min-h-[460px] max-h-[540px]">
            {!failedImages[activeSpace.id] ? (
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeSpace.id}
                  src={activeSpace.image}
                  alt={activeSpace.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [activeSpace.id]: true }))}
                  initial={{ opacity: 0.35, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.35 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full h-full object-cover aspect-[12/11] lg:aspect-auto"
                />
              </AnimatePresence>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-gradient-to-br from-[#F2EFE9] to-[#E6DFD3]">
                <p className="font-display text-2xl text-stone-800">{activeSpace.title}</p>
                <p className="text-sm text-stone-600 mt-2">{activeSpace.aspectLabel}</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-4 left-4 inline-flex items-center gap-2 px-3.5 py-2 bg-stone-950/75 hover:bg-stone-950 text-white text-xs font-medium rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
            >
              <Expand className="w-4 h-4" />
              <span>הגדלה לצפייה מלאה</span>
            </button>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-7 space-y-4 flex-1 flex flex-col justify-center shadow-[0_8px_30px_rgba(20,16,12,0.03)]">
              <div className="text-xs text-stone-500 flex items-center gap-2">
                <span className="font-mono-num text-[#8C6D46] font-semibold">{`0${activeIndex + 1}`}</span>
                <span aria-hidden="true">·</span>
                <span>{activeSpace.subtitle}</span>
              </div>
              <h4 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-snug">
                {activeSpace.title}
              </h4>
              <p className="text-stone-600 text-base leading-relaxed">
                {activeSpace.description}
              </p>
              <div className="pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + SPACES.length) % SPACES.length)}
                  className="p-2.5 rounded-lg border border-stone-200 hover:bg-[#F2EFE9] text-stone-700 transition-colors cursor-pointer"
                  aria-label="תמונה קודמת"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % SPACES.length)}
                  className="p-2.5 rounded-lg border border-stone-200 hover:bg-[#F2EFE9] text-stone-700 transition-colors cursor-pointer"
                  aria-label="תמונה הבאה"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono-num text-stone-500 mr-auto">
                  {`${activeIndex + 1} / ${SPACES.length}`}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {SPACES.map((space, idx) => (
                <button
                  key={space.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`relative rounded-lg overflow-hidden aspect-square border-2 transition-all cursor-pointer ${
                    idx === activeIndex ? 'border-[#8C6D46] opacity-100 scale-[1.03]' : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                  aria-label={space.tabLabel}
                >
                  <img
                    src={space.image}
                    alt={space.tabLabel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/94 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="גלריית תמונות"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 left-5 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="סגור גלריה"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="max-w-5xl w-full space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-stone-900 border border-white/10">
              <img
                src={activeSpace.image}
                alt={activeSpace.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain mx-auto"
              />
            </div>
            <div className="flex items-center justify-between text-white px-2">
              <div>
                <h4 className="font-display text-xl font-bold">{activeSpace.title}</h4>
                <p className="text-sm text-stone-300">{activeSpace.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + SPACES.length) % SPACES.length)}
                  className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="הקודם"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % SPACES.length)}
                  className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="הבא"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
