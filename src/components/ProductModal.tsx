import { useState } from 'react';
import { X, Check, Cpu, Monitor, Camera, BatteryCharging, ShoppingBag } from 'lucide-react';
import type { Product } from '../shared/types';
import { calculateUnitPrice, formatUZS } from '../shared/pricing';
import { ProductImage } from './ProductImage';

interface ProductModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, storage: string, openCheckout?: boolean) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedStorage, setSelectedStorage] = useState(
    product.storageOptions[0] || 'Standart'
  );
  const [selectedColor, setSelectedColor] = useState(
    product.colors[0]?.name || 'Standart'
  );

  const unitPrice = calculateUnitPrice(
    product.price,
    product.storageOptions,
    selectedStorage,
    product.brand
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Oynani yopish"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-lg bg-white/90 border border-zinc-200 flex items-center justify-center text-zinc-700 hover:text-[#0D0D0F] hover:bg-zinc-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Image & Hardware Specs */}
          <div className="md:col-span-6 bg-[#F7F7F8] p-6 sm:p-8 flex flex-col justify-between gap-6 border-b md:border-b-0 md:border-r border-zinc-200">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-white border border-zinc-200">
              <ProductImage
                src={product.imageUrl}
                alt={`${product.brand} ${product.name}`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded-lg border border-zinc-200">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
                  <Monitor className="w-3.5 h-3.5 text-[#FF5500]" />
                  <span>Ekran</span>
                </div>
                <p className="font-semibold text-[#0D0D0F]">{product.specs.display}</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-zinc-200">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
                  <Cpu className="w-3.5 h-3.5 text-[#FF5500]" />
                  <span>Protsessor</span>
                </div>
                <p className="font-semibold text-[#0D0D0F]">{product.specs.chip}</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-zinc-200">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
                  <Camera className="w-3.5 h-3.5 text-[#FF5500]" />
                  <span>Kamera</span>
                </div>
                <p className="font-semibold text-[#0D0D0F]">{product.specs.camera}</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-zinc-200">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
                  <BatteryCharging className="w-3.5 h-3.5 text-[#FF5500]" />
                  <span>Batareya</span>
                </div>
                <p className="font-semibold text-[#0D0D0F]">{product.specs.battery}</p>
              </div>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-[#0D0D0F]">{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{product.warranty}</span>
                <span aria-hidden="true">·</span>
                <span className={product.inStock ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
                  {product.inStock ? 'Sotuvda mavjud' : 'Hozircha tugagan'}
                </span>
              </div>

              <div>
                <h2 id="pdp-title" className="font-display text-2xl sm:text-3xl font-bold text-[#0D0D0F]">
                  {product.name}
                </h2>
                <p className="text-sm text-zinc-600 mt-1">{product.subtitle}</p>
              </div>

              <div className="pt-1">
                <p className="font-mono text-2xl font-bold text-[#0D0D0F] tabular-nums">
                  {formatUZS(unitPrice)}
                </p>
                {product.oldPrice && (
                  <p className="font-mono text-sm text-zinc-400 line-through tabular-nums">
                    {formatUZS(product.oldPrice)}
                  </p>
                )}
              </div>

              {/* Storage Selector */}
              <div className="space-y-2 pt-2">
                <span className="block text-xs font-semibold text-zinc-700">
                  Xotira hajmi: <span className="text-[#0D0D0F]">{selectedStorage}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.storageOptions.map((storage) => {
                    const active = storage === selectedStorage;
                    return (
                      <button
                        key={storage}
                        type="button"
                        onClick={() => setSelectedStorage(storage)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#0D0D0F] text-white border-[#0D0D0F]'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        {storage}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Selector */}
              <div className="space-y-2 pt-1">
                <span className="block text-xs font-semibold text-zinc-700">
                  Rang: <span className="text-[#0D0D0F]">{selectedColor}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = color.name === selectedColor;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#FF5500] bg-orange-50 text-[#0D0D0F]'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#FF5500]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-zinc-200 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => {
                  onAddToCart(product, selectedColor, selectedStorage, false);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0D0D0F] hover:bg-zinc-800 disabled:bg-zinc-300 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Savatga qo‘shish</span>
              </button>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => {
                  onAddToCart(product, selectedColor, selectedStorage, true);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#FF5500] hover:bg-[#E04800] disabled:bg-zinc-300 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                Darhol buyurtma berish
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
