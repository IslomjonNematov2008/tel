import { useMemo, useState } from 'react';
import { Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import type { BrandCategory, Product } from '../shared/types';
import { calculateUnitPrice, formatUZS } from '../shared/pricing';
import { ProductImage } from './ProductImage';

interface CatalogSectionProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  selectedBrand: 'Barchasi' | BrandCategory;
  onSelectBrand: (brand: 'Barchasi' | BrandCategory) => void;
  onAddToCart: (product: Product, color: string, storage: string, openCheckout?: boolean) => void;
  onInspectProduct: (product: Product) => void;
}

type SortOrder = 'featured' | 'price_asc' | 'price_desc';

const BRAND_TABS: Array<'Barchasi' | BrandCategory> = [
  'Barchasi',
  'Apple',
  'Samsung',
  'Xiaomi',
  'Google',
  'Aksessuarlar',
];

export function CatalogSection({
  products,
  loading,
  error,
  selectedBrand,
  onSelectBrand,
  onAddToCart,
  onInspectProduct,
}: CatalogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [cardSelections, setCardSelections] = useState<
    Record<string, { color?: string; storage?: string }>
  >({});

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedBrand !== 'Barchasi' && p.brand !== selectedBrand) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    });

    if (sortOrder === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, selectedBrand, searchQuery, sortOrder]);

  const setCardOption = (productId: string, field: 'color' | 'storage', value: string) => {
    setCardSelections((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        [field]: value,
      },
    }));
  };

  return (
    <section id="catalog" className="bg-white py-14 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Heading & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-zinc-200">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#FF5500] tracking-wide">
              Interaktiv katalog
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0D0D0F] [text-wrap:balance]">
              Eng so‘nggi modellar va aksessuarlar
            </h2>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Model yoki brend qidirish..."
                aria-label="Model yoki brend qidirish"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-zinc-200 bg-[#F7F7F8] text-sm text-[#0D0D0F] placeholder:text-zinc-500 focus:bg-white focus:border-[#FF5500] focus:outline-none transition-colors"
              />
            </div>

            <div className="relative sm:w-52">
              <SlidersHorizontal className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                aria-label="Saralash"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-zinc-200 bg-[#F7F7F8] text-sm font-medium text-[#0D0D0F] focus:bg-white focus:border-[#FF5500] focus:outline-none transition-colors cursor-pointer"
              >
                <option value="featured">Ommabop modellar</option>
                <option value="price_asc">Arzonidan qimmatiga</option>
                <option value="price_desc">Qimmatidan arzoniga</option>
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Brand Menu Tabs */}
        <div
          id="brands"
          role="tablist"
          aria-label="Brendlar menyusi"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {BRAND_TABS.map((brand) => {
            const active = selectedBrand === brand;
            return (
              <button
                key={brand}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onSelectBrand(brand)}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FF5500] text-white'
                    : 'bg-[#F7F7F8] text-zinc-700 hover:bg-zinc-200 hover:text-[#0D0D0F]'
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>

        {/* Loading / Error / Empty / Populated States */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-zinc-200 bg-white overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-zinc-100" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-zinc-200 rounded" />
                  <div className="h-5 w-48 bg-zinc-200 rounded" />
                  <div className="h-5 w-32 bg-zinc-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-[#F7F7F8] p-12 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#0D0D0F]">
              So‘rovingiz bo‘yicha telefon topilmadi
            </p>
            <p className="text-sm text-zinc-600">
              Qidiruv so‘zini o‘zgartiring yoki barcha brendlarni ko‘ring.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectBrand('Barchasi');
              }}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-[#0D0D0F] text-white text-sm font-medium hover:bg-[#FF5500] transition-colors cursor-pointer"
            >
              Barchasini ko‘rsatish
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const sel = cardSelections[product.id];
              const activeStorage = sel?.storage || product.storageOptions[0] || 'Standart';
              const activeColor = sel?.color || product.colors[0]?.name || 'Standart';
              const displayPrice = calculateUnitPrice(
                product.price,
                product.storageOptions,
                activeStorage,
                product.brand
              );

              return (
                <article
                  key={product.id}
                  className="group rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div>
                    {/* Product Photography */}
                    <button
                      type="button"
                      onClick={() => onInspectProduct(product)}
                      className="block w-full aspect-[4/3] bg-[#F7F7F8] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF5500]"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={`${product.brand} ${product.name}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>

                    {/* Content */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span className="font-semibold text-[#0D0D0F]">{product.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.warranty}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            product.inStock ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'
                          }
                        >
                          {product.inStock ? 'Mavjud' : 'Tugagan'}
                        </span>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => onInspectProduct(product)}
                          className="text-left font-display text-lg font-bold text-[#0D0D0F] hover:text-[#FF5500] transition-colors cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <p className="text-xs text-zinc-600 mt-1 line-clamp-1">{product.subtitle}</p>
                      </div>

                      {/* Quick Variant Selectors */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5" aria-label="Rang tanlash">
                          {product.colors.map((c) => {
                            const selected = c.name === activeColor;
                            return (
                              <button
                                key={c.name}
                                type="button"
                                title={c.name}
                                aria-label={`Rang: ${c.name}`}
                                onClick={() => setCardOption(product.id, 'color', c.name)}
                                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                                  selected
                                    ? 'ring-2 ring-[#FF5500] ring-offset-1 border-black/25 scale-110'
                                    : 'border-black/20 hover:scale-105'
                                }`}
                                style={{ backgroundColor: c.hex }}
                              />
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1">
                          {product.storageOptions.slice(0, 3).map((st) => {
                            const selected = st === activeStorage;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setCardOption(product.id, 'storage', st)}
                                className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  selected
                                    ? 'bg-[#0D0D0F] text-white'
                                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                                }`}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Price & Action Footer */}
                  <div className="px-5 pb-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-base font-bold text-[#0D0D0F] tabular-nums">
                        {formatUZS(displayPrice)}
                      </p>
                      {product.oldPrice && (
                        <p className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                          {formatUZS(product.oldPrice)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectProduct(product)}
                        className="px-3 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-[#0D0D0F] hover:border-zinc-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Batafsil
                      </button>
                      <button
                        type="button"
                        disabled={!product.inStock}
                        onClick={() =>
                          onAddToCart(product, activeColor, activeStorage, false)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF5500] hover:bg-[#E04800] disabled:bg-zinc-300 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Savatga</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
