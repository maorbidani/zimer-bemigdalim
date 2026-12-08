import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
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
    subtitle: 'עציצים ובוגנוויליה · דק מרוצף · פינת קפה',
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

export function GalleryShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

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

  return (
    <section id="spaces" className="py-20 lg:py-28 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#8C6D46]">תמונות אמיתיות מתוך המתחם</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">
            כל פינה בצימר שתוכננה לחופשה זוגית מושלמת
          </h2>
        </div>

        {/* Interactive Space Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2EFE9] border border-stone-200 rounded-xl">
          {SPACES.map((space, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={space.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

      {/* Main Split Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Dominant Focal Image */}
        <div className="lg:col-span-7 relative group rounded-2xl overflow-hidden border border-stone-200 bg-[#F2EFE9] min-h-[340px] sm:min-h-[480px] max-h-[580px]">
          {!failedImages[activeSpace.id] ? (
            <img
              src={activeSpace.image}
              alt={activeSpace.title}
              referrerPolicy="no-referrer"
              onError={() => setFailedImages((prev) => ({ ...prev, [activeSpace.id]: true }))}
              className="w-full h-full object-cover aspect-[12/11] lg:aspect-auto transition-transform duration-500 group-hover:scale-[1.015]"
            />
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

        {/* Architectural Description + Secondary Thumbnails */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-7 space-y-4 flex-1 flex flex-col justify-center">
            <div className="text-xs text-stone-500 flex items-center gap-2">
              <span>{`0${activeIndex + 1}`}</span>
              <span aria-hidden="true">·</span>
              <span>{activeSpace.subtitle}</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-snug">
              {activeSpace.title}
            </h3>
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

          {/* Thumbnail Strip */}
          <div className="grid grid-cols-7 gap-2">
            {SPACES.map((space, idx) => (
              <button
                key={space.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative rounded-lg overflow-hidden aspect-square border-2 transition-all cursor-pointer ${
                  idx === activeIndex ? 'border-[#8C6D46] opacity-100' : 'border-transparent opacity-65 hover:opacity-100'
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

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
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
