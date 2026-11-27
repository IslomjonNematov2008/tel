import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';
import type {
  DeliveryMethod,
  PaymentMethod,
  Product,
  PublicOrderReceipt,
} from '../shared/types';
import {
  calculateDeliveryFee,
  calculateUnitPrice,
  DELIVERY_METHOD_LABELS,
  FREE_DELIVERY_THRESHOLD,
  formatUZS,
  PAYMENT_METHOD_LABELS,
} from '../shared/pricing';
import { ProductImage } from './ProductImage';

export interface CartEntry {
  key: string;
  product: Product;
  selectedColor: string;
  selectedStorage: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartEntry[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onOrderSuccess: (receipt: PublicOrderReceipt) => void;
  onTrackOrder: (orderCode: string) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
  onTrackOrder,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998 ');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('kuryer');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('naqd');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PublicOrderReceipt | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((sum, entry) => {
    const unitPrice = calculateUnitPrice(
      entry.product.price,
      entry.product.storageOptions,
      entry.selectedStorage,
      entry.product.brand
    );
    return sum + unitPrice * entry.quantity;
  }, 0);

  const deliveryFee = items.length > 0 ? calculateDeliveryFee(subtotal, deliveryMethod) : 0;
  const totalAmount = subtotal + deliveryFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryMethod,
          address: deliveryMethod === 'kuryer' ? address : "Do'kondan olib ketish",
          paymentMethod,
          note,
          items: items.map((entry) => ({
            productId: entry.product.id,
            quantity: entry.quantity,
            selectedColor: entry.selectedColor,
            selectedStorage: entry.selectedStorage,
          })),
        }),
      });

      const data = (await response.json()) as {
        order?: PublicOrderReceipt;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setErrorMsg(data.error || "Buyurtmani yuborishda xatolik yuz berdi.");
        return;
      }

      setReceipt(data.order);
      onOrderSuccess(data.order);
      setCustomerName('');
      setAddress('');
      setNote('');
    } catch {
      setErrorMsg("Server bilan aloqa o'rnatib bo'lmadi. Qayta urinib ko'ring.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReceipt(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Savat va onlayn buyurtma"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col border-l border-zinc-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FF5500]" />
            <h2 className="font-display text-lg font-bold text-[#0D0D0F]">
              {receipt ? 'Buyurtma tasdig‘i' : 'Savatcha va buyurtma'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Savatni yopish"
            className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-[#0D0D0F] hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {receipt ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                <div className="flex items-center gap-2.5 text-emerald-800">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <div>
                    <p className="font-display text-lg font-bold">
                      Buyurtma qabul qilindi!
                    </p>
                    <p className="font-mono text-sm font-semibold">
                      Kod: #{receipt.orderCode}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-emerald-900">
                  Operatorlarimiz tez orada siz bilan bog‘lanishadi. Buyurtma holatini kuzatish
                  bo‘limida kodingiz orqali tekshirishingiz mumkin.
                </p>
              </div>

              {/* Telegram Delivery Indicator */}
              <div
                className={`rounded-xl border p-4 text-sm flex items-start gap-3 ${
                  receipt.telegramStatus === 'sent'
                    ? 'border-zinc-200 bg-[#F7F7F8] text-[#0D0D0F]'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <Send className="w-4 h-4 text-[#FF5500] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {receipt.telegramStatus === 'sent'
                      ? 'Telegram kanalga real vaqtda yuborildi'
                      : receipt.telegramStatus === 'not_configured'
                      ? 'Buyurtma saqlandi (Telegram bot token Admin panelda kutilmoqda)'
                      : 'Buyurtma saqlandi (Telegram kanalga yuborishda xatolik)'}
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {receipt.telegramStatus === 'sent'
                      ? 'Menejerlar Telegram kanalda yangi zakazni darhol ko‘rishdi.'
                      : 'Admin paneldagi Telegram bo‘limidan qayta yuborish mumkin.'}
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-xl border border-zinc-200 p-4 space-y-3">
                <h3 className="text-xs font-semibold text-zinc-500">Buyurtma tarkibi</h3>
                <div className="divide-y divide-zinc-100">
                  {receipt.items.map((item, i) => (
                    <div key={i} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-[#0D0D0F]">
                          {item.brand} {item.productName}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {item.selectedStorage} · {item.selectedColor} · {item.quantity} dona
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#0D0D0F] tabular-nums shrink-0">
                        {formatUZS(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-zinc-200 flex items-center justify-between text-base font-bold text-[#0D0D0F]">
                  <span>Jami to‘lov</span>
                  <span className="font-mono tabular-nums">{formatUZS(receipt.totalAmount)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const code = receipt.orderCode;
                    handleClose();
                    onTrackOrder(code);
                  }}
                  className="flex-1 py-3 px-4 rounded-lg bg-[#0D0D0F] hover:bg-[#FF5500] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Buyurtma holatini kuzatish
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="py-3 px-4 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-sm font-semibold text-[#0D0D0F] transition-colors cursor-pointer"
                >
                  Yopish
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#F7F7F8] flex items-center justify-center text-zinc-400">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-lg font-bold text-[#0D0D0F]">
                Savatchangiz bo‘sh
              </p>
              <p className="text-sm text-zinc-500 max-w-xs mx-auto">
                Katalogdan yoqqan smartfon yoki aksessuarni tanlab savatga qo‘shing.
              </p>
            </div>
          ) : (
            <>
              {/* Item List */}
              <div className="space-y-3">
                {items.map((entry) => {
                  const unitPrice = calculateUnitPrice(
                    entry.product.price,
                    entry.product.storageOptions,
                    entry.selectedStorage,
                    entry.product.brand
                  );
                  return (
                    <div
                      key={entry.key}
                      className="flex gap-3.5 p-3 rounded-xl border border-zinc-200 bg-white"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F7F7F8] shrink-0">
                        <ProductImage
                          src={entry.product.imageUrl}
                          alt={entry.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-[#0D0D0F] truncate">
                            {entry.product.brand} {entry.product.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(entry.key)}
                            aria-label="O'chirish"
                            className="text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {entry.selectedStorage} · {entry.selectedColor}
                        </p>
                        <div className="flex items-center justify-between mt-2.5">
                          <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(entry.key, -1)}
                              aria-label="Kamaytirish"
                              className="w-7 h-7 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(entry.key, 1)}
                              aria-label="Ko'paytirish"
                              className="w-7 h-7 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#0D0D0F] tabular-nums">
                            {formatUZS(unitPrice * entry.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Totals */}
              <div className="rounded-xl bg-[#F7F7F8] border border-zinc-200 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Mahsulotlar qiymati</span>
                  <span className="font-mono tabular-nums">{formatUZS(subtotal)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Yetkazib berish</span>
                  <span className="font-mono tabular-nums">
                    {deliveryFee === 0 ? 'Bepul' : formatUZS(deliveryFee)}
                  </span>
                </div>
                {deliveryMethod === 'kuryer' && subtotal < FREE_DELIVERY_THRESHOLD && (
                  <p className="text-xs text-zinc-500">
                    {formatUZS(FREE_DELIVERY_THRESHOLD)} dan yuqori xaridlarga yetkazish bepul.
                  </p>
                )}
                <div className="pt-2 border-t border-zinc-200 flex justify-between font-bold text-base text-[#0D0D0F]">
                  <span>Jami</span>
                  <span className="font-mono text-[#FF5500] tabular-nums">
                    {formatUZS(totalAmount)}
                  </span>
                </div>
              </div>

              {/* Online Order Form */}
              <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-display text-base font-bold text-[#0D0D0F]">
                  Onlayn buyurtma ma’lumotlari
                </h3>

                {errorMsg && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="order-name" className="block text-xs font-semibold text-zinc-700">
                    Ismingiz
                  </label>
                  <input
                    id="order-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Masalan: Azizbek Karimov"
                    className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="order-phone" className="block text-xs font-semibold text-zinc-700">
                    Telefon raqamingiz
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 font-mono text-sm focus:border-[#FF5500] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-zinc-700">
                    Yetkazib berish usuli
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['kuryer', 'olib_ketish'] as DeliveryMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setDeliveryMethod(method)}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          deliveryMethod === method
                            ? 'border-[#FF5500] bg-orange-50 text-[#0D0D0F]'
                            : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        {DELIVERY_METHOD_LABELS[method]}
                      </button>
                    ))}
                  </div>
                </div>

                {deliveryMethod === 'kuryer' && (
                  <div className="space-y-1.5">
                    <label htmlFor="order-address" className="block text-xs font-semibold text-zinc-700">
                      Yetkazib berish manzili
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Shahar, tuman, ko‘cha va uy raqami"
                      className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-zinc-700">To‘lov turi</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['naqd', 'karta', 'muddatli'] as PaymentMethod[]).map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`px-2.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          paymentMethod === pm
                            ? 'border-[#0D0D0F] bg-[#0D0D0F] text-white'
                            : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        {PAYMENT_METHOD_LABELS[pm]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="order-note" className="block text-xs font-semibold text-zinc-700">
                    Qo‘shimcha izoh (ixtiyoriy)
                  </label>
                  <textarea
                    id="order-note"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Masalan: Soat 18:00 dan keyin yetkazing"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none resize-none"
                  />
                </div>
              </form>
            </>
          )}
        </div>

        {/* Sticky Checkout Button */}
        {!receipt && items.length > 0 && (
          <div className="p-4 sm:px-6 border-t border-zinc-200 bg-white">
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-lg bg-[#FF5500] hover:bg-[#E04800] disabled:bg-zinc-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Buyurtma yuborilmoqda...'
                  : `Buyurtmani tasdiqlash · ${formatUZS(totalAmount)}`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
