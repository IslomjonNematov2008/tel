import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  AdminAuthStatus,
  BrandCategory,
  DeliveryMethod,
  OrderItem,
  OrderItemInput,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicOrderReceipt,
  TelegramConfigStatus,
} from './src/shared/types.ts';
import {
  calculateDeliveryFee,
  calculateUnitPrice,
  DELIVERY_METHOD_LABELS,
  formatUZS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from './src/shared/pricing.ts';

interface StoreData {
  nextOrderSeq: number;
  products: Product[];
  orders: OrderRecord[];
  adminAuth: {
    passwordHash: string | null;
    salt: string | null;
  };
  telegramConfig: {
    botToken: string | null;
    channelId: string | null;
  };
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const VALID_BRANDS: BrandCategory[] = ['Apple', 'Samsung', 'Xiaomi', 'Google', 'Aksessuarlar'];
const VALID_STATUSES: OrderStatus[] = [
  'yangi',
  'tasdiqlandi',
  'yetkazilmoqda',
  'yakunlandi',
  'bekor_qilindi',
];
const VALID_PAYMENTS: PaymentMethod[] = ['naqd', 'karta', 'muddatli'];
const VALID_DELIVERY: DeliveryMethod[] = ['kuryer', 'olib_ketish'];

function createSeedProducts(): Product[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'fnx-iphone-16-pro-max',
      brand: 'Apple',
      name: 'iPhone 16 Pro Max',
      subtitle: 'A18 Pro chip · 6.9" Super Retina XDR · Titan korpus',
      price: 17_450_000,
      oldPrice: 18_500_000,
      storageOptions: ['256 GB', '512 GB', '1 TB'],
      colors: [
        { name: 'Qora titan', hex: '#1C1C1E' },
        { name: 'Tabiiy titan', hex: '#8E8D8A' },
        { name: 'Cho‘l oltini', hex: '#C5A284' },
      ],
      imageUrl: '/src/assets/images/phone_iphone_pro_1795762052576.jpg',
      warranty: '1 yil rasmiy kafolat',
      inStock: true,
      featured: true,
      specs: {
        display: '6.9" LTPO OLED 120Hz',
        chip: 'Apple A18 Pro (3nm)',
        camera: '48 MP + 48 MP + 12 MP (5x)',
        battery: '4685 mAh · MagSafe 25W',
      },
      createdAt: now,
    },
    {
      id: 'fnx-samsung-s25-ultra',
      brand: 'Samsung',
      name: 'Galaxy S25 Ultra',
      subtitle: 'Snapdragon 8 Elite · S-Pen · 200 MP kamera',
      price: 15_800_000,
      oldPrice: 16_900_000,
      storageOptions: ['256 GB', '512 GB', '1 TB'],
      colors: [
        { name: 'Qora titan', hex: '#18181B' },
        { name: 'Kumush titan', hex: '#D4D4D8' },
        { name: 'Olovrang maxsus', hex: '#FF5500' },
      ],
      imageUrl: '/src/assets/images/phone_samsung_ultra_1795762052083.jpg',
      warranty: '1 yil rasmiy kafolat',
      inStock: true,
      featured: true,
      specs: {
        display: '6.9" Dynamic AMOLED 2X',
        chip: 'Snapdragon 8 Elite',
        camera: '200 MP + 50 MP + 50 MP + 10 MP',
        battery: '5000 mAh · 45W tez quvvat',
      },
      createdAt: now,
    },
    {
      id: 'fnx-xiaomi-15-ultra',
      brand: 'Xiaomi',
      name: 'Xiaomi 15 Ultra',
      subtitle: 'Leica Summilux optika · Olovrang charm · 90W',
      price: 13_200_000,
      oldPrice: 14_100_000,
      storageOptions: ['256 GB', '512 GB', '1 TB'],
      colors: [
        { name: 'Olovrang charm', hex: '#FF5500' },
        { name: 'Qora mat', hex: '#18181B' },
        { name: 'Oq keramik', hex: '#F4F4F5' },
      ],
      imageUrl: '/src/assets/images/phone_xiaomi_orange_1795762052817.jpg',
      warranty: '1 yil kafolat',
      inStock: true,
      featured: true,
      specs: {
        display: '6.73" 2K AMOLED 120Hz',
        chip: 'Snapdragon 8 Elite',
        camera: '50 MP 1" Leica + 200 MP Periskop',
        battery: '5410 mAh · 90W simli / 80W simsiz',
      },
      createdAt: now,
    },
    {
      id: 'fnx-iphone-16-pro',
      brand: 'Apple',
      name: 'iPhone 16 Pro',
      subtitle: 'Ixcham flagship · 4K 120fps Dolby Vision',
      price: 14_900_000,
      storageOptions: ['128 GB', '256 GB', '512 GB'],
      colors: [
        { name: 'Qora titan', hex: '#1C1C1E' },
        { name: 'Oq titan', hex: '#F2F2F7' },
        { name: 'Tabiiy titan', hex: '#8E8D8A' },
      ],
      imageUrl: '/src/assets/images/phone_iphone_pro_1795762052576.jpg',
      warranty: '1 yil rasmiy kafolat',
      inStock: true,
      featured: false,
      specs: {
        display: '6.3" Super Retina XDR 120Hz',
        chip: 'Apple A18 Pro (3nm)',
        camera: '48 MP + 48 MP + 12 MP (5x)',
        battery: '3582 mAh · USB-C',
      },
      createdAt: now,
    },
    {
      id: 'fnx-samsung-s25-plus',
      brand: 'Samsung',
      name: 'Galaxy S25+',
      subtitle: 'QHD+ AMOLED · Galaxy AI · Yengil alyuminiy',
      price: 11_950_000,
      storageOptions: ['256 GB', '512 GB'],
      colors: [
        { name: 'Tungi qora', hex: '#18181B' },
        { name: 'Kumushrang', hex: '#E4E4E7' },
      ],
      imageUrl: '/src/assets/images/phone_samsung_ultra_1795762052083.jpg',
      warranty: '1 yil rasmiy kafolat',
      inStock: true,
      featured: false,
      specs: {
        display: '6.7" QHD+ AMOLED 120Hz',
        chip: 'Snapdragon 8 Elite for Galaxy',
        camera: '50 MP + 12 MP + 10 MP',
        battery: '4900 mAh · 45W',
      },
      createdAt: now,
    },
    {
      id: 'fnx-google-pixel-9-pro',
      brand: 'Google',
      name: 'Pixel 9 Pro XL',
      subtitle: 'Tensor G4 · Gemini AI · Toza Android 15',
      price: 12_600_000,
      storageOptions: ['128 GB', '256 GB', '512 GB'],
      colors: [
        { name: 'Obsidian qora', hex: '#141416' },
        { name: 'Chinni oq', hex: '#F8FAFC' },
      ],
      imageUrl: '/src/assets/images/phone_iphone_pro_1795762052576.jpg',
      warranty: '1 yil do‘kon kafolati',
      inStock: true,
      featured: false,
      specs: {
        display: '6.8" Super Actua LTPO',
        chip: 'Google Tensor G4',
        camera: '50 MP + 48 MP + 48 MP (5x)',
        battery: '5060 mAh · 37W',
      },
      createdAt: now,
    },
    {
      id: 'fnx-xiaomi-14t-pro',
      brand: 'Xiaomi',
      name: 'Xiaomi 14T Pro',
      subtitle: '144Hz AMOLED · 120W HyperCharge · Dimensity 9300+',
      price: 7_850_000,
      oldPrice: 8_400_000,
      storageOptions: ['256 GB', '512 GB'],
      colors: [
        { name: 'Titan qora', hex: '#18181B' },
        { name: 'Titan kulrang', hex: '#71717A' },
      ],
      imageUrl: '/src/assets/images/phone_xiaomi_orange_1795762052817.jpg',
      warranty: '1 yil rasmiy kafolat',
      inStock: true,
      featured: false,
      specs: {
        display: '6.67" 144Hz AMOLED',
        chip: 'Dimensity 9300+',
        camera: '50 MP Leica + 50 MP Telephoto',
        battery: '5000 mAh · 120W (19 daq.)',
      },
      createdAt: now,
    },
    {
      id: 'fnx-pro-anc-bundle',
      brand: 'Aksessuarlar',
      name: 'Fonix ANC Pro & 65W GaN To‘plam',
      subtitle: 'Faol shovqin bosuvchi quloqchin + 2 portli tez quvvatlagich',
      price: 1_150_000,
      oldPrice: 1_350_000,
      storageOptions: ['Standart'],
      colors: [
        { name: 'Qora olovrang', hex: '#18181B' },
        { name: 'Oq', hex: '#F4F4F5' },
      ],
      imageUrl: '/src/assets/images/phone_accessories_bundle_1795762052824.jpg',
      warranty: '6 oy kafolat',
      inStock: true,
      featured: false,
      specs: {
        display: 'Bluetooth 5.4 · Multipoint',
        chip: '48dB Hybrid ANC',
        camera: '65W PD 3.0 GaN Adapter',
        battery: '38 soat avtonom ishlash',
      },
      createdAt: now,
    },
  ];
}

function loadStore(): StoreData {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      nextOrderSeq: 1001,
      products: createSeedProducts(),
      orders: [],
      adminAuth: { passwordHash: null, salt: null },
      telegramConfig: { botToken: null, channelId: null },
    };
    saveStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      nextOrderSeq: typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : 1001,
      products: Array.isArray(parsed.products) && parsed.products.length > 0
        ? parsed.products
        : createSeedProducts(),
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      adminAuth: parsed.adminAuth || { passwordHash: null, salt: null },
      telegramConfig: parsed.telegramConfig || { botToken: null, channelId: null },
    };
  } catch {
    const fallback: StoreData = {
      nextOrderSeq: 1001,
      products: createSeedProducts(),
      orders: [],
      adminAuth: { passwordHash: null, salt: null },
      telegramConfig: { botToken: null, channelId: null },
    };
    saveStore(fallback);
    return fallback;
  }
}

function saveStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

let store: StoreData = loadStore();

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getEffectiveTelegramCredentials(): {
  botToken: string;
  channelId: string;
  source: 'env' | 'saved' | 'none';
} {
  const envToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const envChannel = (process.env.TELEGRAM_CHANNEL_ID || '').trim();
  if (envToken && envChannel) {
    return { botToken: envToken, channelId: envChannel, source: 'env' };
  }
  const savedToken = (store.telegramConfig.botToken || '').trim();
  const savedChannel = (store.telegramConfig.channelId || '').trim();
  if (savedToken && savedChannel) {
    return { botToken: savedToken, channelId: savedChannel, source: 'saved' };
  }
  return {
    botToken: envToken || savedToken,
    channelId: envChannel || savedChannel,
    source: 'none',
  };
}

function maskToken(token: string): string {
  if (!token) return '';
  if (token.length <= 12) return '****';
  return `${token.slice(0, 6)}••••${token.slice(-4)}`;
}

async function sendTelegramMessage(
  htmlText: string
): Promise<{ ok: boolean; messageId?: number; error?: string; notConfigured?: boolean }> {
  const { botToken, channelId } = getEffectiveTelegramCredentials();
  if (!botToken || !channelId) {
    return {
      ok: false,
      notConfigured: true,
      error: "Telegram bot token yoki kanal ID sozlanmagan.",
    };
  }

  try {
    const endpoint = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: channelId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const payload = (await response.json()) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };

    if (!response.ok || !payload.ok) {
      return {
        ok: false,
        error: payload.description || `Telegram API xatosi (${response.status})`,
      };
    }

    return {
      ok: true,
      messageId: payload.result?.message_id,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Tarmoq xatosi',
    };
  }
}

function formatOrderTelegramHtml(order: OrderRecord): string {
  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. <b>${escapeHtml(item.brand)} ${escapeHtml(item.productName)}</b> (${escapeHtml(
          item.selectedStorage
        )}, ${escapeHtml(item.selectedColor)}) × ${item.quantity} — <code>${escapeHtml(
          formatUZS(item.lineTotal)
        )}</code>`
    )
    .join('\n');

  const deliveryLabel = DELIVERY_METHOD_LABELS[order.deliveryMethod];
  const paymentLabel = PAYMENT_METHOD_LABELS[order.paymentMethod];
  const deliveryCostText =
    order.deliveryFee === 0 ? 'Bepul' : formatUZS(order.deliveryFee);

  const lines = [
    `<b>🟠 YANGI BUYURTMA #${escapeHtml(order.orderCode)}</b>`,
    '',
    `<b>👤 Mijoz:</b> ${escapeHtml(order.customerName)}`,
    `<b>📞 Telefon:</b> <code>${escapeHtml(order.customerPhone)}</code>`,
    `<b>🚚 Yetkazish:</b> ${escapeHtml(deliveryLabel)}`,
    `<b>📍 Manzil:</b> ${escapeHtml(order.address || "Do'kondan olib ketish")}`,
    `<b>💳 To'lov turi:</b> ${escapeHtml(paymentLabel)}`,
  ];

  if (order.note) {
    lines.push(`<b>📝 Izoh:</b> ${escapeHtml(order.note)}`);
  }

  lines.push(
    '',
    `<b>📱 Mahsulotlar:</b>`,
    itemLines,
    '',
    `<b>📦 Yetkazib berish:</b> ${escapeHtml(deliveryCostText)}`,
    `<b>💰 JAMI TO'LOV:</b> <b>${escapeHtml(formatUZS(order.totalAmount))}</b>`,
    `<b>🕒 Vaqt:</b> ${escapeHtml(new Date(order.createdAt).toLocaleString('uz-UZ'))}`
  );

  return lines.join('\n');
}

function getAuthMode(): AdminAuthStatus {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    return { configured: true, mode: 'env' };
  }
  if (store.adminAuth.passwordHash && store.adminAuth.salt) {
    return { configured: true, mode: 'claimed' };
  }
  return { configured: false, mode: 'unclaimed' };
}

function verifyPassword(candidate: string): boolean {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (store.adminAuth.passwordHash && store.adminAuth.salt) {
    const derived = crypto.scryptSync(candidate, store.adminAuth.salt, 64);
    const stored = Buffer.from(store.adminAuth.passwordHash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }
  return false;
}

function issueSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin avtorizatsiyasi talab qilinadi.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Sessiya muddati tugagan yoki yaroqsiz.' });
    return;
  }
  next();
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Public: Catalog
  app.get('/api/products', (req: Request, res: Response) => {
    const brand = typeof req.query.brand === 'string' ? req.query.brand : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    let result = store.products;
    if (brand && brand !== 'Barchasi') {
      result = result.filter((p) => p.brand === brand);
    }
    if (q) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q)
      );
    }
    res.json({ products: result });
  });

  // Public: Place Online Order + Real-Time Telegram Notification
  app.post('/api/orders', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const deliveryMethod = body.deliveryMethod as DeliveryMethod;
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const paymentMethod = body.paymentMethod as PaymentMethod;
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) : '';
    const rawItems = Array.isArray(body.items) ? (body.items as OrderItemInput[]) : [];

    if (customerName.length < 2 || customerName.length > 80) {
      res.status(400).json({ error: "Iltimos, to'g'ri ism kiriting (kamida 2 ta harf)." });
      return;
    }

    const digitsOnly = customerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 9 || digitsOnly.length > 15) {
      res.status(400).json({ error: "Telefon raqamingizni to'g'ri kiriting (masalan: +998 90 123 45 67)." });
      return;
    }

    if (!VALID_DELIVERY.includes(deliveryMethod)) {
      res.status(400).json({ error: "Yetkazib berish usulini tanlang." });
      return;
    }

    if (deliveryMethod === 'kuryer' && (address.length < 4 || address.length > 200)) {
      res.status(400).json({ error: "Yetkazib berish manzilini aniq kiriting." });
      return;
    }

    if (!VALID_PAYMENTS.includes(paymentMethod)) {
      res.status(400).json({ error: "To'lov turini tanlang." });
      return;
    }

    if (rawItems.length === 0 || rawItems.length > 20) {
      res.status(400).json({ error: "Savatchada kamida bitta mahsulot bo'lishi kerak." });
      return;
    }

    const verifiedItems: OrderItem[] = [];
    for (const item of rawItems) {
      if (!item || typeof item.productId !== 'string') {
        res.status(400).json({ error: "Mahsulot ma'lumoti noto'g'ri." });
        return;
      }
      const product = store.products.find((p) => p.id === item.productId);
      if (!product) {
        res.status(400).json({ error: "Tanlangan mahsulot topilmadi." });
        return;
      }
      if (!product.inStock) {
        res.status(400).json({ error: `${product.name} hozircha sotuvda mavjud emas.` });
        return;
      }
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
        res.status(400).json({ error: "Mahsulot soni 1 dan 20 gacha bo'lishi kerak." });
        return;
      }

      const selectedStorage = product.storageOptions.includes(item.selectedStorage)
        ? item.selectedStorage
        : product.storageOptions[0] || 'Standart';
      const validColor = product.colors.some((c) => c.name === item.selectedColor)
        ? item.selectedColor
        : product.colors[0]?.name || 'Standart';

      const unitPrice = calculateUnitPrice(
        product.price,
        product.storageOptions,
        selectedStorage,
        product.brand
      );

      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        unitPrice,
        quantity: qty,
        selectedColor: validColor,
        selectedStorage,
        lineTotal: unitPrice * qty,
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryFee = calculateDeliveryFee(subtotal, deliveryMethod);
    const totalAmount = subtotal + deliveryFee;

    const seq = store.nextOrderSeq++;
    const orderCode = `FNX-${seq}`;
    const now = new Date().toISOString();

    const newOrder: OrderRecord = {
      id: crypto.randomUUID(),
      orderCode,
      customerName,
      customerPhone,
      deliveryMethod,
      address: deliveryMethod === 'olib_ketish' ? "Do'kondan olib ketish (Toshkent, Malika bozori)" : address,
      paymentMethod,
      note,
      items: verifiedItems,
      subtotal,
      deliveryFee,
      totalAmount,
      status: 'yangi',
      telegramStatus: 'not_configured',
      createdAt: now,
      updatedAt: now,
    };

    const tgResult = await sendTelegramMessage(formatOrderTelegramHtml(newOrder));
    if (tgResult.ok) {
      newOrder.telegramStatus = 'sent';
      newOrder.telegramMessageId = tgResult.messageId;
    } else if (tgResult.notConfigured) {
      newOrder.telegramStatus = 'not_configured';
      newOrder.telegramError = tgResult.error;
    } else {
      newOrder.telegramStatus = 'failed';
      newOrder.telegramError = tgResult.error;
    }

    store.orders.unshift(newOrder);
    saveStore(store);

    const receipt: PublicOrderReceipt = {
      orderCode: newOrder.orderCode,
      status: newOrder.status,
      items: newOrder.items,
      subtotal: newOrder.subtotal,
      deliveryFee: newOrder.deliveryFee,
      totalAmount: newOrder.totalAmount,
      deliveryMethod: newOrder.deliveryMethod,
      paymentMethod: newOrder.paymentMethod,
      telegramStatus: newOrder.telegramStatus,
      createdAt: newOrder.createdAt,
      updatedAt: newOrder.updatedAt,
    };

    res.status(201).json({ order: receipt });
  });

  // Public: Track order status (non-PII summary only)
  app.get('/api/orders/track/:code', (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!/^FNX-\d{3,8}$/.test(code)) {
      res.status(400).json({ error: "Buyurtma kodi noto'g'ri (masalan: FNX-1001)." });
      return;
    }
    const found = store.orders.find((o) => o.orderCode === code);
    if (!found) {
      res.status(404).json({ error: "Bunday buyurtma kodi topilmadi." });
      return;
    }
    const receipt: PublicOrderReceipt = {
      orderCode: found.orderCode,
      status: found.status,
      items: found.items,
      subtotal: found.subtotal,
      deliveryFee: found.deliveryFee,
      totalAmount: found.totalAmount,
      deliveryMethod: found.deliveryMethod,
      paymentMethod: found.paymentMethod,
      telegramStatus: found.telegramStatus,
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    };
    res.json({ order: receipt });
  });

  // Admin Auth Status
  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    res.json(getAuthMode());
  });

  // First-Run Admin Bootstrap (only when no env passcode and not claimed yet)
  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    const mode = getAuthMode();
    if (mode.configured) {
      res.status(403).json({ error: "Admin paroli allaqachon o'rnatilgan." });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: "Parol kamida 6 ta belgidan iborat bo'lishi kerak." });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    store.adminAuth = { passwordHash: hash, salt };
    saveStore(store);
    const token = issueSessionToken();
    res.json({ token });
  });

  // Admin Login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const mode = getAuthMode();
    if (!mode.configured) {
      res.status(400).json({ error: "Avval birinchi admin parolini o'rnating." });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyPassword(password)) {
      res.status(401).json({ error: "Parol noto'g'ri." });
      return;
    }
    const token = issueSessionToken();
    res.json({ token });
  });

  // Protected Admin: Orders List
  app.get('/api/admin/orders', requireAdmin, (_req: Request, res: Response) => {
    res.json({ orders: store.orders });
  });

  // Protected Admin: Update Order Status (+ real-time Telegram status update)
  app.patch('/api/admin/orders/:id/status', requireAdmin, async (req: Request, res: Response) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Buyurtma topilmadi.' });
      return;
    }
    const status = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: "Noto'g'ri buyurtma holati." });
      return;
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    saveStore(store);

    const statusText = ORDER_STATUS_LABELS[status];
    const updateMsg = [
      `<b>🔄 BUYURTMA HOLATI YANGILANDI #${escapeHtml(order.orderCode)}</b>`,
      `<b>Holat:</b> ${escapeHtml(statusText)}`,
      `<b>Mijoz:</b> ${escapeHtml(order.customerName)} (${escapeHtml(order.customerPhone)})`,
    ].join('\n');
    await sendTelegramMessage(updateMsg);

    res.json({ order });
  });

  // Protected Admin: Resend Order to Telegram
  app.post('/api/admin/orders/:id/resend-telegram', requireAdmin, async (req: Request, res: Response) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Buyurtma topilmadi.' });
      return;
    }
    const tgResult = await sendTelegramMessage(formatOrderTelegramHtml(order));
    if (tgResult.ok) {
      order.telegramStatus = 'sent';
      order.telegramMessageId = tgResult.messageId;
      order.telegramError = undefined;
    } else if (tgResult.notConfigured) {
      order.telegramStatus = 'not_configured';
      order.telegramError = tgResult.error;
    } else {
      order.telegramStatus = 'failed';
      order.telegramError = tgResult.error;
    }
    order.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ order, result: tgResult });
  });

  // Protected Admin: Delete Order
  app.delete('/api/admin/orders/:id', requireAdmin, (req: Request, res: Response) => {
    const index = store.orders.findIndex((o) => o.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Buyurtma topilmadi.' });
      return;
    }
    store.orders.splice(index, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Protected Admin: Create Product
  app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const brand = body.brand as BrandCategory;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim() : '';
    const price = Number(body.price);
    const oldPrice = body.oldPrice ? Number(body.oldPrice) : undefined;
    const warranty = typeof body.warranty === 'string' && body.warranty.trim()
      ? body.warranty.trim()
      : '1 yil kafolat';
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

    if (!VALID_BRANDS.includes(brand)) {
      res.status(400).json({ error: "Brendni to'g'ri tanlang." });
      return;
    }
    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Mahsulot nomi kamida 2 ta belgi bolishi kerak.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: "Narx 0 dan katta bo'lishi kerak." });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: "Rasm manzili noto'g'ri (https:// yoki lokal rasm tanlang)." });
      return;
    }

    const storageRaw = Array.isArray(body.storageOptions)
      ? body.storageOptions.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    const storageOptions = storageRaw.length > 0 ? storageRaw : ['256 GB', '512 GB'];

    const colorsRaw = Array.isArray(body.colors) ? body.colors : [];
    const colors = colorsRaw
      .filter(
        (c): c is { name: string; hex: string } =>
          Boolean(c) && typeof c.name === 'string' && typeof c.hex === 'string'
      )
      .slice(0, 5);
    if (colors.length === 0) {
      colors.push({ name: 'Qora', hex: '#18181B' });
    }

    const specsInput = (body.specs || {}) as Record<string, unknown>;
    const newProduct: Product = {
      id: `fnx-${crypto.randomUUID().slice(0, 8)}`,
      brand,
      name,
      subtitle: subtitle || `${brand} rasmiy smartfoni`,
      price: Math.round(price),
      oldPrice: oldPrice && Number.isFinite(oldPrice) && oldPrice > price ? Math.round(oldPrice) : undefined,
      storageOptions,
      colors,
      imageUrl,
      warranty,
      inStock: body.inStock !== false,
      featured: Boolean(body.featured),
      specs: {
        display: typeof specsInput.display === 'string' && specsInput.display.trim() ? specsInput.display.trim() : 'AMOLED 120Hz',
        chip: typeof specsInput.chip === 'string' && specsInput.chip.trim() ? specsInput.chip.trim() : 'Flagship Protsessor',
        camera: typeof specsInput.camera === 'string' && specsInput.camera.trim() ? specsInput.camera.trim() : '50 MP Pro',
        battery: typeof specsInput.battery === 'string' && specsInput.battery.trim() ? specsInput.battery.trim() : '5000 mAh',
      },
      createdAt: new Date().toISOString(),
    };

    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  // Protected Admin: Update Product
  app.patch('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Mahsulot topilmadi.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      product.name = body.name.trim();
    }
    if (typeof body.subtitle === 'string') {
      product.subtitle = body.subtitle.trim();
    }
    if (body.price !== undefined) {
      const nextPrice = Number(body.price);
      if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
        res.status(400).json({ error: 'Narx musbat son bolishi kerak.' });
        return;
      }
      product.price = Math.round(nextPrice);
    }
    if (typeof body.inStock === 'boolean') {
      product.inStock = body.inStock;
    }
    if (typeof body.featured === 'boolean') {
      product.featured = body.featured;
    }
    saveStore(store);
    res.json({ product });
  });

  // Protected Admin: Delete Product
  app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Mahsulot topilmadi.' });
      return;
    }
    store.products.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Protected Admin: Get Telegram Configuration Status (never exposes raw token)
  app.get('/api/admin/telegram', requireAdmin, (_req: Request, res: Response) => {
    const creds = getEffectiveTelegramCredentials();
    const status: TelegramConfigStatus = {
      hasToken: Boolean(creds.botToken),
      maskedToken: maskToken(creds.botToken),
      channelId: creds.channelId,
      source: creds.source,
    };
    res.json(status);
  });

  // Protected Admin: Save Telegram Bot Token & Channel ID
  app.put('/api/admin/telegram', requireAdmin, (req: Request, res: Response) => {
    const botToken = typeof req.body?.botToken === 'string' ? req.body.botToken.trim() : '';
    const channelId = typeof req.body?.channelId === 'string' ? req.body.channelId.trim() : '';

    if (botToken && !/^\d{6,14}:[A-Za-z0-9_-]{20,}$/.test(botToken)) {
      res.status(400).json({ error: "Telegram bot token formati noto'g'ri." });
      return;
    }
    if (!/^(-100\d{5,15}|-\d{5,15}|@[A-Za-z0-9_]{5,32})$/.test(channelId)) {
      res.status(400).json({ error: "Kanal ID formati noto'g'ri (masalan: -1005844978900 yoki @kanal)." });
      return;
    }

    if (botToken) {
      store.telegramConfig.botToken = botToken;
    }
    store.telegramConfig.channelId = channelId;
    saveStore(store);

    const creds = getEffectiveTelegramCredentials();
    res.json({
      hasToken: Boolean(creds.botToken),
      maskedToken: maskToken(creds.botToken),
      channelId: creds.channelId,
      source: creds.source,
    });
  });

  // Protected Admin: Test Telegram Channel Connection
  app.post('/api/admin/telegram/test', requireAdmin, async (_req: Request, res: Response) => {
    const testMsg = [
      `<b>✅ FONIX TELEFON BOZORI — TEST XABARI</b>`,
      '',
      `Telegram bot va kanal aloqasi muvaffaqiyatli ulandi.`,
      `Endi barcha onlayn buyurtmalar real vaqt rejimida shu kanalga yuboriladi.`,
      `<b>Vaqt:</b> ${escapeHtml(new Date().toLocaleString('uz-UZ'))}`,
    ].join('\n');

    const result = await sendTelegramMessage(testMsg);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, messageId: result.messageId });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FONIX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
