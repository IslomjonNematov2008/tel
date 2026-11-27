export type BrandCategory =
  | 'Apple'
  | 'Samsung'
  | 'Xiaomi'
  | 'Google'
  | 'Aksessuarlar';

export type OrderStatus =
  | 'yangi'
  | 'tasdiqlandi'
  | 'yetkazilmoqda'
  | 'yakunlandi'
  | 'bekor_qilindi';

export type PaymentMethod = 'naqd' | 'karta' | 'muddatli';

export type DeliveryMethod = 'kuryer' | 'olib_ketish';

export type TelegramDeliveryStatus = 'sent' | 'failed' | 'not_configured';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductSpecs {
  display: string;
  chip: string;
  camera: string;
  battery: string;
}

export interface Product {
  id: string;
  brand: BrandCategory;
  name: string;
  subtitle: string;
  price: number;
  oldPrice?: number;
  storageOptions: string[];
  colors: ProductColor[];
  imageUrl: string;
  warranty: string;
  inStock: boolean;
  featured: boolean;
  specs: ProductSpecs;
  createdAt: string;
}

export interface OrderItemInput {
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedStorage: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  brand: BrandCategory;
  unitPrice: number;
  quantity: number;
  selectedColor: string;
  selectedStorage: string;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  paymentMethod: PaymentMethod;
  note: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  telegramStatus: TelegramDeliveryStatus;
  telegramMessageId?: number;
  telegramError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicOrderReceipt {
  orderCode: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  telegramStatus: TelegramDeliveryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuthStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
}

export interface TelegramConfigStatus {
  hasToken: boolean;
  maskedToken: string;
  channelId: string;
  source: 'env' | 'saved' | 'none';
}
