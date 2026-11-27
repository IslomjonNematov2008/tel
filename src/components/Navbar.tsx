import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

export type AppView = 'store' | 'track' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({ activeView, onNavigate, cartCount, onOpenCart }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('store', 'hero')}
          className="font-display text-2xl font-bold tracking-tight text-[#0D0D0F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF5500]"
        >
          FONIX
        </button>

        {/* Zone 2: 4 single-line Navigation Links */}
        <nav
          aria-label="Asosiy menyu"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
        >
          <button
            type="button"
            onClick={() => handleNavClick('store', 'catalog')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'store'
                ? 'text-[#0D0D0F] border-[#FF5500]'
                : 'border-transparent hover:text-[#0D0D0F]'
            }`}
          >
            Katalog
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('store', 'brands')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#0D0D0F] transition-colors cursor-pointer"
          >
            Brendlar
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('track')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'track'
                ? 'text-[#0D0D0F] border-[#FF5500]'
                : 'border-transparent hover:text-[#0D0D0F]'
            }`}
          >
            Buyurtma holati
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('admin')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'admin'
                ? 'text-[#0D0D0F] border-[#FF5500]'
                : 'border-transparent hover:text-[#0D0D0F]'
            }`}
          >
            Admin panel
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D0D0F] hover:bg-[#FF5500] text-white text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Savat</span>
            <span className="tabular-nums text-xs font-mono bg-white/15 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Menyuni yopish' : 'Menyuni ochish'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-zinc-200 text-[#0D0D0F] hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Interactive Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('store', 'catalog')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#0D0D0F] hover:bg-zinc-100 cursor-pointer"
          >
            Katalog
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('store', 'brands')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#0D0D0F] hover:bg-zinc-100 cursor-pointer"
          >
            Brendlar
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('track')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#0D0D0F] hover:bg-zinc-100 cursor-pointer"
          >
            Buyurtma holati
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('admin')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#FF5500] hover:bg-orange-50 cursor-pointer"
          >
            Admin panel
          </button>
        </div>
      )}
    </header>
  );
}
