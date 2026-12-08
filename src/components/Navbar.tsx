import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface NavbarProps {
  onBookClick: () => void;
}

const NAV_LINKS = [
  { href: '#spaces', label: 'הסוויטה והבריכה' },
  { href: '#amenities', label: 'אבזור ופינוקים' },
  { href: '#extras', label: 'חוויות ותוספות' },
  { href: '#reviews', label: 'המלצות' },
  { href: '#shomron', label: 'שומרון והגעה' },
];

export function Navbar({ onBookClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 h-16 transition-all duration-300 ${
        scrolled
          ? 'bg-[#FAF8F5]/92 backdrop-blur-xl border-b border-stone-200/80 shadow-[0_4px_24px_rgba(20,16,12,0.06)]'
          : 'bg-stone-950/35 backdrop-blur-md border-b border-white/10'
      }`}
    >
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          className={`font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 transition-colors ${
            scrolled ? 'text-stone-900' : 'text-white'
          }`}
        >
          הצימר במגדלים
        </a>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav
          className={`hidden lg:flex items-center gap-7 text-sm font-medium transition-colors ${
            scrolled ? 'text-stone-600' : 'text-stone-200'
          }`}
          aria-label="ניווט ראשי"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent ${
                scrolled
                  ? 'hover:text-stone-900 hover:border-[#8C6D46]'
                  : 'hover:text-white hover:border-[#E4CFAF]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              scrolled
                ? 'bg-[#8C6D46] hover:bg-[#725736] text-white'
                : 'bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm'
            }`}
          >
            <span className="sm:hidden">להזמנה</span>
            <span className="hidden sm:inline">בדיקת זמינות</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`lg:hidden p-2.5 rounded-lg border transition-colors cursor-pointer ${
              scrolled
                ? 'text-stone-700 hover:text-stone-900 border-stone-200 bg-white'
                : 'text-white hover:bg-white/10 border-white/20 bg-stone-950/40'
            }`}
            aria-label={mobileOpen ? 'סגור תפריט' : 'פתח תפריט'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#FAF8F5] border-b border-stone-200 px-6 py-5 space-y-3 shadow-lg">
          <nav className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-base font-medium text-stone-800 hover:text-[#8C6D46] py-1.5"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#faq"
              onClick={() => setMobileOpen(false)}
              className="text-base font-medium text-stone-800 hover:text-[#8C6D46] py-1.5"
            >
              שאלות נפוצות
            </a>
          </nav>
          <div className="pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onBookClick();
              }}
              className="w-full py-2.5 bg-[#8C6D46] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              להזמנה ובדיקת זמינות
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
