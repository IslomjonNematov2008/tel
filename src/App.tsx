import { useCallback, useEffect, useState } from 'react';
import type { BrandCategory, Product, PublicOrderReceipt } from './shared/types';
import { Navbar, type AppView } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CatalogSection } from './components/CatalogSection';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, type CartEntry } from './components/CartDrawer';
import { OrderTracker } from './components/OrderTracker';
import { AdminPanel } from './components/AdminPanel';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('store');
  const [selectedBrand, setSelectedBrand] = useState<'Barchasi' | BrandCategory>('Barchasi');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartEntry[]>([]);
  const [trackCode, setTrackCode] = useState('');
  const [toastText, setToastText] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const res = await fetch('/api/products');
      const data = (await res.json()) as { products?: Product[]; error?: string };
      if (!res.ok) {
        setProductsError(data.error || "Katalogni yuklab bo'lmadi.");
        return;
      }
      setProducts(data.products || []);
    } catch {
      setProductsError("Server bilan aloqa o'rnatib bo'lmadi.");
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(null), 2600);
    return () => clearTimeout(timer);
  }, [toastText]);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'store' && sectionId) {
      requestAnimationFrame(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (
    product: Product,
    color: string,
    storage: string,
    openCheckout = false
  ) => {
    const key = `${product.id}__${color}__${storage}`;
    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(20, item.quantity + 1) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          product,
          selectedColor: color,
          selectedStorage: storage,
          quantity: 1,
        },
      ];
    });

    if (openCheckout) {
      setCartOpen(true);
    } else {
      setToastText(`${product.name} (${storage}) savatga qo'shildi`);
    }
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleOrderSuccess = (_receipt: PublicOrderReceipt) => {
    setCartItems([]);
  };

  const totalCartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0D0D0F]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'store' && (
          <>
            <HeroSection
              onExploreCatalog={() => handleNavigate('store', 'catalog')}
              onQuickTrack={() => handleNavigate('track')}
            />
            <CatalogSection
              products={products}
              loading={loadingProducts}
              error={productsError}
              selectedBrand={selectedBrand}
              onSelectBrand={setSelectedBrand}
              onAddToCart={handleAddToCart}
              onInspectProduct={setInspectedProduct}
            />
          </>
        )}

        {activeView === 'track' && <OrderTracker initialCode={trackCode} />}

        {activeView === 'admin' && <AdminPanel onProductsChanged={fetchProducts} />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="bg-[#0D0D0F] text-zinc-400 border-t border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-bold text-white">FONIX</span>
            <span aria-hidden="true">·</span>
            <span>Toshkent, Malika savdo majmuasi</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('store', 'catalog')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('track')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Buyurtma holati
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-[#FF5500] transition-colors cursor-pointer"
            >
              Admin panel
            </button>
          </div>
          <p>© {new Date().getFullYear()} FONIX Telefon Bozori</p>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {inspectedProduct && (
        <ProductModal
          product={inspectedProduct}
          onClose={() => setInspectedProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Cart & Online Order Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderSuccess={handleOrderSuccess}
        onTrackOrder={(code) => {
          setTrackCode(code);
          setActiveView('track');
        }}
      />

      {/* Non-intrusive Add-to-Cart Toast */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-xl bg-[#0D0D0F] text-white border border-zinc-800 shadow-lg flex items-center gap-3 text-sm"
        >
          <span>{toastText}</span>
          <button
            type="button"
            onClick={() => {
              setToastText(null);
              setCartOpen(true);
            }}
            className="text-[#FF5500] font-semibold hover:underline cursor-pointer"
          >
            Savatni ochish
          </button>
        </div>
      )}
    </div>
  );
}
