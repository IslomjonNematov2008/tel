import { ArrowRight, ShieldCheck, Truck, CreditCard, Send } from 'lucide-react';
import { ProductImage } from './ProductImage';

interface HeroSectionProps {
  onExploreCatalog: () => void;
  onQuickTrack: () => void;
}

export function HeroSection({ onExploreCatalog, onQuickTrack }: HeroSectionProps) {
  return (
    <section id="hero" className="bg-[#0D0D0F] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch py-12 lg:py-16">
          {/* Left Narrative & Primary CTA */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-[#FF5500] tracking-wide">
              Rasmiy smartfonlar bozori · Toshkent va viloyatlar
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              Flagship telefonlar. Tezkor onlayn buyurtma.
            </h1>
            <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl">
              Apple, Samsung, Xiaomi va Google smartfonlarini original kafolat bilan tanlang.
              Buyurtmangiz bir zumda rasmiylashtiriladi va kuryer orqali eshigingizgacha yetkaziladi.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#FF5500] hover:bg-[#E04800] text-white font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Katalogni ko‘rish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onQuickTrack}
                className="inline-flex items-center px-5 py-3.5 rounded-lg border border-zinc-700 hover:border-zinc-500 text-zinc-200 hover:text-white font-medium text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buyurtmani tekshirish
              </button>
            </div>
          </div>

          {/* Right Hero Photography */}
          <div className="lg:col-span-6 flex items-stretch">
            <div className="w-full rounded-xl overflow-hidden border border-zinc-800 bg-[#18181B] min-h-[260px] lg:min-h-[420px]">
              <ProductImage
                src="/src/assets/images/hero_flagship_phones_1795762052465.jpg"
                alt="Zamonaviy flagship smartfonlar kolleksiyasi"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Trust Strip */}
        <div className="border-t border-zinc-800 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#FF5500] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">100% Original Kafolat</p>
              <p className="text-xs text-zinc-400 mt-0.5">IMEI ro‘yxatdan o‘tgan rasmiy qurilmalar</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#FF5500] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Toshkent bo‘ylab 2 soatda</p>
              <p className="text-xs text-zinc-400 mt-0.5">5 mln so‘mdan yuqori buyurtmaga bepul</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-[#FF5500] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Qulay to‘lov usullari</p>
              <p className="text-xs text-zinc-400 mt-0.5">Naqd, karta yoki 0% muddatli to‘lov</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Send className="w-5 h-5 text-[#FF5500] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Real vaqtda tasdiq</p>
              <p className="text-xs text-zinc-400 mt-0.5">Telegram kanal orqali darhol qayta ishlash</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
