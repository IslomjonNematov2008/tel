import type { BrandCategory, OrderStatus, PaymentMethod, DeliveryMethod } from './types.ts';

export const FREE_DELIVERY_THRESHOLD = 5_000_000;
export const STANDARD_DELIVERY_FEE = 35_000;

export function getStoragePriceDelta(
  storageOptions: string[],
  selectedStorage: string,
  brand: BrandCategory
): number {
  if (brand === 'Aksessuarlar' || storageOptions.length <= 1) {
    return 0;
  }
  const idx = storageOptions.indexOf(selectedStorage);
  if (idx <= 0) {
    return 0;
  }
  return idx * 1_200_000;
}

export function calculateUnitPrice(
  basePrice: number,
  storageOptions: string[],
  selectedStorage: string,
  brand: BrandCategory
): number {
  return basePrice + getStoragePriceDelta(storageOptions, selectedStorage, brand);
}

export function calculateDeliveryFee(subtotal: number, deliveryMethod: DeliveryMethod): number {
  if (deliveryMethod === 'olib_ketish') {
    return 0;
  }
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

export function formatUZS(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  yangi: 'Yangi',
  tasdiqlandi: 'Tasdiqlandi',
  yetkazilmoqda: 'Yetkazilmoqda',
  yakunlandi: 'Yakunlandi',
  bekor_qilindi: 'Bekor qilindi',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  naqd: 'Naqd pul',
  karta: 'Karta (Click / Payme)',
  muddatli: "Muddatli to'lov (0%)",
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  kuryer: 'Kuryer orqali yetkazish',
  olib_ketish: "Do'kondan olib ketish",
};
