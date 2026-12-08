import { Menu, X } from 'lucide-react';
import { useState } from 'react';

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

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-2xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
        >
          הצימר במגדלים
        </a>

        {/* Zone 2: Concise Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-stone-600" aria-label="ניווט ראשי">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#8C6D46]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="px-4 py-2 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            בדיקת זמינות והזמנה
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2.5 text-stone-700 hover:text-stone-900 rounded-lg border border-stone-200 bg-white"
            aria-label={mobileOpen ? 'סגור תפריט' : 'פתח תפריט'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#FAF8F5] border-b border-stone-200 px-6 py-5 space-y-3 shadow-sm">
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
          <div className="pt-3 border-t border-stone-200 flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onBookClick();
              }}
              className="w-full py-2.5 bg-[#8C6D46] text-white text-sm font-medium rounded-lg"
            >
              להזמנה ובדיקת זמינות
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
