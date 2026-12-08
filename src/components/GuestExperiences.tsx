import {
  Check,
  ChevronDown,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { VILLA_IMAGES } from '../data/defaults';
import { submitGuestReview } from '../services/firestoreService';
import { GuestReview, SiteContent } from '../types';
import { formatCurrency } from '../utils/datePricing';

interface GuestExperiencesProps {
  siteContent: SiteContent;
  reviews: GuestReview[];
  selectedExtraIds: string[];
  onSelectExtraAndBook: (extraId: string) => void;
}

function safeExternalUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return '#';
}

export function GuestExperiences({
  siteContent,
  reviews,
  selectedExtraIds,
  onSelectExtraAndBook,
}: GuestExperiencesProps) {
  const [activeAttractionIdx, setActiveAttractionIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(siteContent.faqs[0]?.id || null);

  // Guest review submission modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [stayDateLabel, setStayDateLabel] = useState('');
  const [quote, setQuote] = useState('');
  const [highlight, setHighlight] = useState('');
  const [rating, setRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSent, setReviewSent] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const handleReviewSubmit = async () => {
    if (authorName.trim().length < 2 || quote.trim().length < 5) {
      setReviewError('אנא מלאו שם והמלצה קצרה.');
      return;
    }
    setSubmittingReview(true);
    setReviewError('');
    try {
      await submitGuestReview({
        authorName,
        stayDateLabel: stayDateLabel || 'אורחי הצימר',
        rating,
        quote,
        highlight: highlight || 'חופשה זוגית במגדלים',
        approved: false,
      });
      setReviewSent(true);
      setAuthorName('');
      setStayDateLabel('');
      setQuote('');
      setHighlight('');
    } catch {
      setReviewError('לא ניתן היה לשלוח את ההמלצה כרגע. נסו שוב.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getExtraImage = (key: string) => {
    if (key === 'dining') return VILLA_IMAGES.dining;
    if (key === 'terrace') return VILLA_IMAGES.curtainsPool;
    if (key === 'pool') return VILLA_IMAGES.pool;
    if (key === 'kitchen') return VILLA_IMAGES.kitchen;
    return VILLA_IMAGES.spa;
  };

  const activeAttraction = siteContent.attractions[activeAttractionIdx] || siteContent.attractions[0];

  return (
    <>
      {/* SECTION: ABOUT & AMENITIES ("מקום שיש בו הכל") */}
      <section id="amenities" className="py-20 lg:py-28 bg-[#F2EFE9]/75 border-y border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Narrative & 3 Architectural Pillars */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-70px' }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-6"
          >
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-[#8C6D46]">סטנדרט של שקט ואינטימיות</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-900 leading-tight">
                {siteContent.aboutTitle}
              </h2>
              <p className="text-stone-600 text-base leading-relaxed">
                {siteContent.aboutBody}
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-[0_6px_24px_rgba(20,16,12,0.03)]">
                <h3 className="font-semibold text-stone-900 text-base">01. פרטיות מוחלטת לשומרי צניעות</h3>
                <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">
                  מתחם מגודר ושמור בן 500 מ״ר ללא שום חשיפה חיצונית — גם באזור הבריכה והמרפסת.
                </p>
              </div>
              <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-[0_6px_24px_rgba(20,16,12,0.03)]">
                <h3 className="font-semibold text-stone-900 text-base">02. מוכן לשומרי כשרות ושבת</h3>
                <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">
                  כיור כפול, כלי אוכל טבולים וגמישות מיוחדת בצ׳ק-אאוט במוצאי שבת ({siteContent.shabbatCheckOut}).
                </p>
              </div>
              <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-[0_6px_24px_rgba(20,16,12,0.03)]">
                <h3 className="font-semibold text-stone-900 text-base">03. חוויה מפנקת עד הפרט הקטן</h3>
                <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">
                  חלוקים רכים, מכונת אספרסו עם קפסולות, משחקי זוגיות, קריוקי ונשנושים שמחכים לכם עם ההגעה.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Full Amenities Matrix */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-70px' }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 space-y-6 shadow-[0_12px_40px_rgba(20,16,12,0.04)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                  מקום שיש בו הכל...
                </h3>
                <p className="text-sm text-stone-500 mt-1">כל המתקנים כלולים במחיר השהייה שלכם</p>
              </div>
              <span className="font-mono-num text-sm text-[#8C6D46] font-semibold">
                {`${siteContent.facilities.length} פריטי אבזור ופינוק`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              {siteContent.facilities.map((facility, idx) => (
                <div key={`${facility}-${idx}`} className="flex items-start gap-3 text-sm text-stone-800">
                  <span className="w-5 h-5 rounded-full bg-[#FAF6F0] border border-[#DFCEB8] text-[#8C6D46] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3" />
                  </span>
                  <span className="leading-snug">{facility}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 text-sm text-stone-700">
              <span className="font-semibold text-stone-900">הטבות והחזרים: </span>
              {siteContent.vouchersNote}
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION: DARK OBSIDIAN CURATED EXTRAS ("מרחיבים את החוויה") */}
      <section id="extras" className="py-20 lg:py-28 bg-[#151310] text-stone-100 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-70px' }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3 max-w-2xl mb-12"
          >
            <p className="text-xs font-medium tracking-wide text-[#C6A273]">
              תוספות מיוחדות להתאמה אישית
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
              מרחיבים את החוויה
            </h2>
            <p className="text-stone-300 text-base leading-relaxed">
              ניתן לצרף כל חוויה ישירות בעת ההזמנה או לתאם מולנו לאחר שריון התאריכים (אינן כלולות במחיר הבסיס).
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {siteContent.extras.map((extra, idx) => {
              const isSelected = selectedExtraIds.includes(extra.id);
              return (
                <motion.article
                  key={extra.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.5, delay: 0.08 * idx, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-[#1E1B17] border border-white/10 rounded-2xl overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    <div className="aspect-[12/10] bg-stone-900 overflow-hidden relative">
                      <img
                        src={getExtraImage(extra.imageKey)}
                        alt={extra.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#1E1B17] to-transparent"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="p-6 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                        <span>חוויה מומלצת</span>
                        <span className="font-mono-num text-[#E4CFAF] font-semibold">
                          {extra.priceLabel || formatCurrency(extra.estimatedCost)}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white">{extra.title}</h3>
                      <p className="text-sm text-stone-300 leading-relaxed">{extra.description}</p>
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-2">
                    <button
                      type="button"
                      onClick={() => onSelectExtraAndBook(extra.id)}
                      className={`w-full py-3 px-4 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#C6A273]/20 border border-[#C6A273] text-[#E4CFAF]'
                          : 'bg-[#C6A273] hover:bg-[#B28D5E] text-stone-950 font-semibold'
                      }`}
                    >
                      {isSelected ? 'נבחר להזמנה שלך ✓' : 'צרף להזמנה ושריין תאריך'}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION: TESTIMONIALS ("לא חוסכים בחוויות טובות") */}
      <section id="reviews" className="py-20 lg:py-28 bg-[#F2EFE9]/70 border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs font-medium tracking-wide text-[#8C6D46]">מילים של זוגות שהתארחו אצלנו</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">לא חוסכים בחוויות טובות</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setReviewSent(false);
                setReviewModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 hover:border-[#8C6D46] text-stone-800 text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#8C6D46]" />
              <span>שתפו את החוויה שלכם</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((rev, idx) => (
              <motion.blockquote
                key={rev.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.45, delay: 0.05 * idx, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-[0_8px_28px_rgba(20,16,12,0.03)]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-[#8C6D46]">{rev.highlight}</span>
                    <div className="flex items-center gap-0.5 text-[#8C6D46]" aria-label={`דירוג ${rev.rating} מתוך 5`}>
                      {Array.from({ length: rev.rating }).map((_, starIdx) => (
                        <Star key={starIdx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-stone-700 text-base leading-relaxed">״{rev.quote}״</p>
                </div>

                <footer className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span className="font-semibold text-stone-900">{rev.authorName}</span>
                  <span>{rev.stayDateLabel}</span>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: DISCOVER SHOMRON & LOCATION */}
      <section id="shomron" className="py-20 lg:py-28 px-4 sm:px-8 max-w-7xl mx-auto space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-stone-200 bg-[#F2EFE9] group">
            <img
              src={VILLA_IMAGES.dining}
              alt="מגלים את השומרון — יקבים וקולינריה"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover min-h-[320px] transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-[#8C6D46]">מדריך האזור לזוגות</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">מגלים את השומרון</h2>
              <p className="text-stone-600 text-base">
                מגוון אטרקציות, יקבי בוטיק, מעיינות נסתרים ועגלות קפה במרחק נסיעה קצרה מהצימר.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 p-1 bg-[#F2EFE9] border border-stone-200 rounded-xl self-start">
              {siteContent.attractions.map((group, idx) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setActiveAttractionIdx(idx)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    idx === activeAttractionIdx
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {group.category}
                </button>
              ))}
            </div>

            {activeAttraction && (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-4 shadow-[0_8px_28px_rgba(20,16,12,0.03)]">
                <h3 className="font-display text-2xl font-bold text-stone-900">{activeAttraction.title}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeAttraction.items.map((spot, idx) => (
                    <div
                      key={`${spot}-${idx}`}
                      className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200/80 text-sm text-stone-800"
                    >
                      <Check className="w-4 h-4 text-[#8C6D46] shrink-0" />
                      <span>{spot}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Location & Navigation */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_12px_40px_rgba(20,16,12,0.04)]">
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-wide text-[#8C6D46]">מיקום והגעה</p>
              <h2 className="text-3xl font-bold text-stone-900">להרגיש קרובים בלי לנסוע רחוק</h2>
              <p className="text-stone-600 text-base leading-relaxed">
                כותבים ב-Waze ״הצימר במגדלים״ ומגיעים בקלות. רק 45 דקות מתל אביב ו-40 דקות מירושלים, ביישוב מגדלים הצופה להר הסרטבה.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-stone-700">
              <MapPin className="w-4 h-4 text-[#8C6D46] shrink-0" />
              <span>{siteContent.address}</span>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={safeExternalUrl(siteContent.wazeUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg transition-colors"
              >
                <Navigation className="w-4 h-4" />
                <span>ניווט ב-Waze</span>
              </a>
              <a
                href={safeExternalUrl(siteContent.mapsUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF8F5] border border-stone-200 hover:border-[#8C6D46] text-stone-800 text-sm font-medium rounded-lg transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#8C6D46]" />
                <span>Google Maps</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 h-72 sm:h-80 rounded-xl overflow-hidden border border-stone-200 bg-[#F2EFE9]">
            <iframe
              title="מפת הגעה לצימר במגדלים"
              src="https://maps.google.com/maps?q=Migdalim%20Samaria&t=&z=14&ie=UTF8&iwloc=&output=embed"
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* SECTION: FAQ ACCORDION */}
      <section id="faq" className="py-16 lg:py-24 px-4 sm:px-8 max-w-4xl mx-auto">
        <div className="text-center space-y-2 mb-10">
          <p className="text-xs font-medium tracking-wide text-[#8C6D46]">מידע שימושי לפני הזמנה</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">שאלות נפוצות</h2>
        </div>

        <div className="space-y-3">
          {siteContent.faqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id} className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full px-6 py-4 text-right flex items-center justify-between gap-4 hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="font-semibold text-stone-900 text-base">{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-stone-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-stone-600 leading-relaxed border-t border-stone-100">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* OBSIDIAN FOOTER */}
      <footer className="bg-[#110F0D] text-stone-300 border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          <div className="space-y-3">
            <div className="font-display text-2xl font-bold text-white">הצימר במגדלים</div>
            <p className="text-sm text-stone-400 leading-relaxed">
              רגעים של להתאהב מחדש — 500 מ״ר של שלווה ופרטיות מוחלטת מול נופי השומרון והר הסרטבה.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">יצירת קשר והגעה</div>
            <a
              href={`tel:${siteContent.phone.replace(/[^0-9+]/g, '')}`}
              className="flex items-center gap-2 hover:text-white transition-colors font-mono-num"
            >
              <Phone className="w-4 h-4 text-[#C6A273]" />
              <span>{siteContent.phone}</span>
            </a>
            <a
              href={`https://wa.me/${siteContent.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C6A273]" />
              <span>שליחת הודעה בוואטסאפ</span>
            </a>
            <div className="flex items-center gap-2 text-stone-400">
              <MapPin className="w-4 h-4 text-[#C6A273]" />
              <span>{siteContent.address}</span>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="font-semibold text-white">קישורים מהירים</div>
            <div className="flex flex-col gap-2 items-start">
              <a href="#booking" className="hover:text-white transition-colors">
                בדיקת זמינות והזמנה
              </a>
              <a href="#faq" className="hover:text-white transition-colors">
                שאלות נפוצות
              </a>
              <a
                href={`https://instagram.com/${encodeURIComponent(siteContent.instagramHandle.replace(/^@/, ''))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#C6A273]" />
                <span dir="ltr">{siteContent.instagramHandle}</span>
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-stone-800/80 py-5 px-4 sm:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>© {new Date().getFullYear()} הצימר במגדלים. כל הזכויות שמורות.</span>
          <span>מגלים את השומרון · לזוגות בלבד</span>
        </div>
      </footer>

      {/* Review Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="שליחת המלצה"
        >
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-stone-900">שתפו את החוויה שלכם</h3>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="סגור"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reviewSent ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-base font-medium text-stone-900">תודה רבה על ההמלצה!</p>
                <p className="text-sm text-stone-600">
                  המילים החמות שלכם נשלחו לבעלי הצימר ותפורסמנה באתר לאחר אישור.
                </p>
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="w-full py-2.5 bg-[#8C6D46] text-white text-sm font-medium rounded-xl cursor-pointer"
                >
                  סגירה
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">שמות (לדוגמה: דני ומיכל)</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">חודש האירוח</label>
                    <input
                      type="text"
                      value={stayDateLabel}
                      onChange={(e) => setStayDateLabel(e.target.value)}
                      placeholder="דצמבר 2026"
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">דירוג</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono-num"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} כוכבים
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">כותרת קצרה</label>
                  <input
                    type="text"
                    value={highlight}
                    onChange={(e) => setHighlight(e.target.value)}
                    placeholder="חופשה מושלמת ושקטה"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">החוויה שלכם</label>
                  <textarea
                    rows={3}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>

                {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}

                <button
                  type="button"
                  disabled={submittingReview}
                  onClick={handleReviewSubmit}
                  className="w-full py-2.5 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-xl cursor-pointer"
                >
                  {submittingReview ? 'שולח...' : 'שליחת המלצה'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
