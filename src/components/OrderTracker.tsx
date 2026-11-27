import { useState, type FormEvent } from 'react';
import { Search, PackageCheck, Clock, Truck, CheckCircle2, XCircle } from 'lucide-react';
import type { OrderStatus, PublicOrderReceipt } from '../shared/types';
import { formatUZS, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../shared/pricing';

interface OrderTrackerProps {
  initialCode?: string;
}

const STEP_SEQUENCE: OrderStatus[] = ['yangi', 'tasdiqlandi', 'yetkazilmoqda', 'yakunlandi'];

export function OrderTracker({ initialCode = '' }: OrderTrackerProps) {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<PublicOrderReceipt | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase().replace(/^#/, '');
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as { order?: PublicOrderReceipt; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'Buyurtma topilmadi.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError("Server bilan bog'lanib bo'lmadi.");
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = order ? STEP_SEQUENCE.indexOf(order.status) : -1;

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="space-y-2 text-center">
        <p className="text-xs font-semibold text-[#FF5500]">Buyurtma holati</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0D0D0F] [text-wrap:balance]">
          Buyurtmangizni real vaqtda kuzating
        </h1>
        <p className="text-sm text-zinc-600">
          Tasdiqlash chekidagi buyurtma kodini kiriting (masalan: <span className="font-mono font-semibold">FNX-1001</span>)
        </p>
      </div>

      <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="FNX-1001"
            aria-label="Buyurtma kodi"
            className="w-full h-12 pl-10 pr-4 rounded-lg border border-zinc-200 bg-white font-mono text-sm text-[#0D0D0F] focus:border-[#FF5500] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-12 px-6 rounded-lg bg-[#FF5500] hover:bg-[#E04800] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? 'Tekshirilmoqda...' : 'Tekshirish'}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200">
            <div>
              <p className="text-xs text-zinc-500">Buyurtma raqami</p>
              <p className="font-mono text-xl font-bold text-[#0D0D0F]">#{order.orderCode}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-500">Joriy holat</p>
              <p
                className={`text-sm font-bold ${
                  order.status === 'bekor_qilindi'
                    ? 'text-red-600'
                    : order.status === 'yakunlandi'
                    ? 'text-emerald-700'
                    : 'text-[#FF5500]'
                }`}
              >
                {ORDER_STATUS_LABELS[order.status]}
              </p>
            </div>
          </div>

          {order.status === 'bekor_qilindi' ? (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>Ushbu buyurtma bekor qilingan.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STEP_SEQUENCE.map((step, idx) => {
                const done = idx <= currentStepIdx;
                const Icon =
                  step === 'yangi'
                    ? Clock
                    : step === 'tasdiqlandi'
                    ? PackageCheck
                    : step === 'yetkazilmoqda'
                    ? Truck
                    : CheckCircle2;
                return (
                  <div
                    key={step}
                    className={`p-3 rounded-xl border text-center space-y-1.5 ${
                      done
                        ? 'border-[#FF5500] bg-orange-50 text-[#0D0D0F]'
                        : 'border-zinc-200 bg-[#F7F7F8] text-zinc-400'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 mx-auto ${
                        done ? 'text-[#FF5500]' : 'text-zinc-400'
                      }`}
                    />
                    <p className="text-xs font-semibold">{ORDER_STATUS_LABELS[step]}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-500">Buyurtma tarkibi</h3>
            <div className="divide-y divide-zinc-100 border-t border-b border-zinc-100">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-2.5 flex justify-between text-sm">
                  <span className="text-[#0D0D0F] font-medium">
                    {item.brand} {item.productName} ({item.selectedStorage}, {item.selectedColor}) ×{' '}
                    {item.quantity}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatUZS(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-zinc-600">
              To‘lov turi: <strong className="text-[#0D0D0F]">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</strong>
            </span>
            <span className="font-mono text-lg font-bold text-[#0D0D0F] tabular-nums">
              Jami: {formatUZS(order.totalAmount)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
