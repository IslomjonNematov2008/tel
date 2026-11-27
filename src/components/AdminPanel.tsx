import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  AlertCircle,
  Search,
} from 'lucide-react';
import type {
  AdminAuthStatus,
  BrandCategory,
  OrderRecord,
  OrderStatus,
  Product,
  TelegramConfigStatus,
} from '../shared/types';
import { formatUZS, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../shared/pricing';
import { ProductImage } from './ProductImage';

interface AdminPanelProps {
  onProductsChanged: () => void;
}

type AdminTab = 'orders' | 'products' | 'telegram';

const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Titan Pro (Qora)',
    url: '/src/assets/images/phone_iphone_pro_1795762052576.jpg',
  },
  {
    label: 'Ultra Stilysli (Qora)',
    url: '/src/assets/images/phone_samsung_ultra_1795762052083.jpg',
  },
  {
    label: 'Flagship (Olovrang charm)',
    url: '/src/assets/images/phone_xiaomi_orange_1795762052817.jpg',
  },
  {
    label: 'Aksessuarlar to‘plami',
    url: '/src/assets/images/phone_accessories_bundle_1795762052824.jpg',
  },
];

export function AdminPanel({ onProductsChanged }: AdminPanelProps) {
  // Session token kept strictly in JS/React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [tgStatus, setTgStatus] = useState<TelegramConfigStatus | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Order filters
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  // New Product form
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newBrand, setNewBrand] = useState<BrandCategory>('Apple');
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStorages, setNewStorages] = useState('128 GB, 256 GB, 512 GB');
  const [newImageUrl, setNewImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [newDisplay, setNewDisplay] = useState('6.7" AMOLED 120Hz');
  const [newChip, setNewChip] = useState('Flagship Protsessor');
  const [newCamera, setNewCamera] = useState('50 MP Pro');
  const [newBattery, setNewBattery] = useState('5000 mAh');

  // Telegram settings form
  const [tgTokenInput, setTgTokenInput] = useState('');
  const [tgChannelInput, setTgChannelInput] = useState('');
  const [tgTesting, setTgTesting] = useState(false);

  const fetchAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth-status');
      const data = (await res.json()) as AdminAuthStatus;
      setAuthStatus(data);
    } catch {
      setAuthError("Server holatini tekshirib bo'lmadi.");
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  const loadAdminData = useCallback(async (authToken: string) => {
    setDataLoading(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [ordersRes, productsRes, tgRes] = await Promise.all([
        fetch('/api/admin/orders', { headers }),
        fetch('/api/products'),
        fetch('/api/admin/telegram', { headers }),
      ]);

      if (ordersRes.status === 401 || tgRes.status === 401) {
        setToken(null);
        setAuthError('Sessiya tugagan. Qaytadan kiring.');
        return;
      }

      const ordersData = (await ordersRes.json()) as { orders?: OrderRecord[] };
      const productsData = (await productsRes.json()) as { products?: Product[] };
      const tgData = (await tgRes.json()) as TelegramConfigStatus;

      setOrders(ordersData.orders || []);
      setProducts(productsData.products || []);
      setTgStatus(tgData);
      if (tgData.channelId) {
        setTgChannelInput(tgData.channelId);
      }
    } catch {
      setActionMessage({ type: 'err', text: "Ma'lumotlarni yuklashda xatolik." });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadAdminData(token);
    }
  }, [token, loadAdminData]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 6) {
      setAuthError("Parol kamida 6 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (passwordInput !== confirmInput) {
      setAuthError('Parollar mos kelmadi.');
      return;
    }
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || "Parolni saqlab bo'lmadi.");
        return;
      }
      setPasswordInput('');
      setConfirmInput('');
      setToken(data.token);
      fetchAuthStatus();
    } catch {
      setAuthError("Server bilan aloqa xatosi.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || "Parol noto'g'ri.");
        return;
      }
      setPasswordInput('');
      setToken(data.token);
    } catch {
      setAuthError("Server bilan aloqa xatosi.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!token) return;
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setActionMessage({ type: 'err', text: data.error || 'Holat yangilanmadi.' });
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order! : o)));
      setActionMessage({
        type: 'ok',
        text: `#${data.order.orderCode} holati "${ORDER_STATUS_LABELS[status]}" ga o'zgartirildi.`,
      });
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleResendTelegram = async (orderId: string) => {
    if (!token) return;
    setActionMessage(null);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}/resend-telegram`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json()) as {
        order?: OrderRecord;
        result?: { ok: boolean; error?: string };
      };
      if (data.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order! : o)));
      }
      if (data.result?.ok) {
        setActionMessage({ type: 'ok', text: 'Buyurtma Telegram kanalga muvaffaqiyatli yuborildi.' });
      } else {
        setActionMessage({
          type: 'err',
          text: data.result?.error || 'Telegramga yuborishda xatolik.',
        });
      }
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!token) return;
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setActionMessage({ type: 'err', text: "Buyurtmani o'chirib bo'lmadi." });
        return;
      }
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setActionMessage({ type: 'ok', text: "Buyurtma o'chirildi." });
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionMessage(null);
    const parsedPrice = Number(newPrice.replace(/\s+/g, ''));
    const storageOptions = newStorages
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          brand: newBrand,
          name: newName,
          subtitle: newSubtitle,
          price: parsedPrice,
          storageOptions,
          imageUrl: newImageUrl,
          specs: {
            display: newDisplay,
            chip: newChip,
            camera: newCamera,
            battery: newBattery,
          },
        }),
      });
      const data = (await res.json()) as { product?: Product; error?: string };
      if (!res.ok || !data.product) {
        setActionMessage({ type: 'err', text: data.error || "Mahsulot qo'shilmadi." });
        return;
      }
      setProducts((prev) => [data.product!, ...prev]);
      onProductsChanged();
      setNewName('');
      setNewSubtitle('');
      setNewPrice('');
      setShowAddProduct(false);
      setActionMessage({ type: 'ok', text: `${data.product.name} katalogga qo'shildi.` });
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleToggleStock = async (product: Product) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ inStock: !product.inStock }),
      });
      const data = (await res.json()) as { product?: Product };
      if (res.ok && data.product) {
        setProducts((prev) => prev.map((p) => (p.id === product.id ? data.product! : p)));
        onProductsChanged();
      }
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        onProductsChanged();
        setActionMessage({ type: 'ok', text: "Mahsulot o'chirildi." });
      }
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleSaveTelegram = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionMessage(null);
    try {
      const res = await fetch('/api/admin/telegram', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          botToken: tgTokenInput.trim() || undefined,
          channelId: tgChannelInput.trim(),
        }),
      });
      const data = (await res.json()) as TelegramConfigStatus & { error?: string };
      if (!res.ok) {
        setActionMessage({ type: 'err', text: data.error || 'Saqlashda xatolik.' });
        return;
      }
      setTgStatus(data);
      setTgTokenInput('');
      setActionMessage({ type: 'ok', text: 'Telegram sozlamalari saqlandi.' });
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    }
  };

  const handleTestTelegram = async () => {
    if (!token) return;
    setTgTesting(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/admin/telegram/test', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; messageId?: number };
      if (!res.ok || !data.ok) {
        setActionMessage({
          type: 'err',
          text: `Telegram xatosi: ${data.error || "Xabar yuborilmadi."}`,
        });
        return;
      }
      setActionMessage({
        type: 'ok',
        text: `Test xabar kanalga yuborildi (Xabar ID: ${data.messageId}).`,
      });
    } catch {
      setActionMessage({ type: 'err', text: 'Tarmoq xatosi.' });
    } finally {
      setTgTesting(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, statusFilter]);

  const kpis = useMemo(() => {
    const totalOrders = orders.length;
    const newOrders = orders.filter((o) => o.status === 'yangi').length;
    const revenue = orders
      .filter((o) => o.status !== 'bekor_qilindi')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const tgSent = orders.filter((o) => o.telegramStatus === 'sent').length;
    return { totalOrders, newOrders, revenue, tgSent };
  }, [orders]);

  // Auth Gate View
  if (!token) {
    return (
      <section className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[#0D0D0F] text-white flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#FF5500]" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0D0D0F]">
              {authStatus?.mode === 'unclaimed'
                ? 'Admin parolini o‘rnatish'
                : 'Admin panelga kirish'}
            </h1>
            <p className="text-sm text-zinc-600">
              {authStatus?.mode === 'unclaimed'
                ? "Ilk bor ishga tushirish: buyurtmalar va Telegram botni boshqarish uchun kamida 6 belgili admin parolini yarating."
                : "Buyurtmalar, mahsulotlar va Telegram kanal integratsiyasini boshqarish uchun parolni kiriting."}
            </p>
          </div>

          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authLoading ? (
            <div className="h-24 bg-zinc-100 rounded-lg animate-pulse" />
          ) : authStatus?.mode === 'unclaimed' ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="setup-pass" className="block text-xs font-semibold text-zinc-700">
                  Yangi admin paroli
                </label>
                <input
                  id="setup-pass"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="setup-confirm" className="block text-xs font-semibold text-zinc-700">
                  Parolni tasdiqlang
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  required
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder="Parolni qayta kiriting"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full h-11 rounded-lg bg-[#FF5500] hover:bg-[#E04800] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submittingAuth ? 'Saqlanmoqda...' : 'Admin panelni faollashtirish'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-pass" className="block text-xs font-semibold text-zinc-700">
                  Admin paroli
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Parolni kiriting"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full h-11 rounded-lg bg-[#0D0D0F] hover:bg-[#FF5500] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submittingAuth ? 'Tekshirilmoqda...' : 'Kirish'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Dashboard Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-semibold text-[#FF5500]">Boshqaruv markazi</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0D0D0F]">
            FONIX Admin Panel
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadAdminData(token)}
            disabled={dataLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
            <span>Yangilash</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setToken(null);
              setOrders([]);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0D0D0F] hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Chiqish</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionMessage && (
        <div
          className={`rounded-xl border p-4 flex items-center gap-2.5 text-sm ${
            actionMessage.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {actionMessage.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Segmented Dashboard Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'orders', label: `Buyurtmalar (${orders.length})` },
            { id: 'products', label: `Mahsulotlar (${products.length})` },
            { id: 'telegram', label: 'Telegram sozlamalari' },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#FF5500] text-white'
                : 'bg-[#F7F7F8] text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Jami buyurtmalar</p>
              <p className="font-mono text-2xl font-bold text-[#0D0D0F] tabular-nums mt-1">
                {kpis.totalOrders}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Yangi buyurtmalar</p>
              <p className="font-mono text-2xl font-bold text-[#FF5500] tabular-nums mt-1">
                {kpis.newOrders}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Telegramga yuborilgan</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {kpis.tgSent}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Umumiy savdo</p>
              <p className="font-mono text-xl font-bold text-[#0D0D0F] tabular-nums mt-1">
                {formatUZS(kpis.revenue)}
              </p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Kod, mijoz ismi yoki telefon bo‘yicha qidirish..."
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-zinc-200 text-sm focus:border-[#FF5500] focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
              className="h-10 px-3.5 rounded-lg border border-zinc-200 text-sm font-medium focus:border-[#FF5500] focus:outline-none cursor-pointer"
            >
              <option value="all">Barcha holatlar</option>
              {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          {/* Orders Table */}
          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-[#F7F7F8] p-12 text-center space-y-2">
              <Package className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="font-display text-base font-semibold text-[#0D0D0F]">
                Hozircha buyurtmalar yo‘q
              </p>
              <p className="text-xs text-zinc-500">
                Mijozlar onlayn buyurtma berganda ular shu yerda va Telegram kanalingizda darhol paydo bo‘ladi.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#F7F7F8] text-xs font-semibold text-zinc-600">
                    <th className="py-3 px-4">Kod</th>
                    <th className="py-3 px-4">Mijoz</th>
                    <th className="py-3 px-4">Mahsulotlar</th>
                    <th className="py-3 px-4 text-right">Summa</th>
                    <th className="py-3 px-4">Telegram</th>
                    <th className="py-3 px-4">Holat</th>
                    <th className="py-3 px-4 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-[#0D0D0F] whitespace-nowrap">
                        #{order.orderCode}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0D0D0F]">{order.customerName}</p>
                        <p className="font-mono text-xs text-zinc-500">{order.customerPhone}</p>
                        <p className="text-xs text-zinc-500 truncate max-w-[200px]">
                          {order.address} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="space-y-0.5 text-xs">
                          {order.items.map((item, i) => (
                            <p key={i} className="text-zinc-700">
                              {item.brand} {item.productName} ({item.selectedStorage},{' '}
                              {item.selectedColor}) × {item.quantity}
                            </p>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#0D0D0F] tabular-nums whitespace-nowrap">
                        {formatUZS(order.totalAmount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {order.telegramStatus === 'sent' ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            Yuborilgan
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleResendTelegram(order.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-orange-50 text-[#FF5500] hover:bg-[#FF5500] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Qayta yuborish</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          aria-label={`#${order.orderCode} holati`}
                          className="h-8 px-2.5 rounded-lg border border-zinc-200 text-xs font-semibold bg-white focus:border-[#FF5500] focus:outline-none cursor-pointer"
                        >
                          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          aria-label="Buyurtmani o'chirish"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS CRUD */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#0D0D0F]">
              Katalogdagi mahsulotlar
            </h2>
            <button
              type="button"
              onClick={() => setShowAddProduct((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF5500] hover:bg-[#E04800] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddProduct ? 'Yopish' : 'Yangi telefon qo‘shish'}</span>
            </button>
          </div>

          {showAddProduct && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-xl border border-zinc-200 bg-[#F7F7F8] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Brend</label>
                <select
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value as BrandCategory)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                >
                  <option value="Apple">Apple</option>
                  <option value="Samsung">Samsung</option>
                  <option value="Xiaomi">Xiaomi</option>
                  <option value="Google">Google</option>
                  <option value="Aksessuarlar">Aksessuarlar</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Model nomi</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Masalan: iPhone 16 Plus"
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Narx (so‘m)</label>
                <input
                  type="number"
                  required
                  min={10000}
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="12500000"
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white font-mono text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700">Qisqa tavsif</label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="A18 chip · 6.7 OLED · 1 yil kafolat"
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">
                  Xotira variantlari (vergul bilan)
                </label>
                <input
                  type="text"
                  value={newStorages}
                  onChange={(e) => setNewStorages(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Rasm tanlash</label>
                <select
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                >
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Ekran</label>
                <input
                  type="text"
                  value={newDisplay}
                  onChange={(e) => setNewDisplay(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Protsessor</label>
                <input
                  type="text"
                  value={newChip}
                  onChange={(e) => setNewChip(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Kamera</label>
                <input
                  type="text"
                  value={newCamera}
                  onChange={(e) => setNewCamera(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">Batareya</label>
                <input
                  type="text"
                  value={newBattery}
                  onChange={(e) => setNewBattery(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-200 bg-white text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-[#0D0D0F] hover:bg-[#FF5500] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Katalogga qo‘shish
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-[#F7F7F8] text-xs font-semibold text-zinc-600">
                  <th className="py-3 px-4">Mahsulot</th>
                  <th className="py-3 px-4">Brend</th>
                  <th className="py-3 px-4 text-right">Asosiy narx</th>
                  <th className="py-3 px-4">Holat</th>
                  <th className="py-3 px-4 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-zinc-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#F7F7F8] shrink-0">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-[#0D0D0F]">{product.name}</p>
                          <p className="text-xs text-zinc-500 line-clamp-1">{product.subtitle}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-700">{product.brand}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0D0D0F] tabular-nums whitespace-nowrap">
                      {formatUZS(product.price)}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(product)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          product.inStock
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {product.inStock ? 'Mavjud' : 'Tugagan'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product.id)}
                        aria-label="Mahsulotni o'chirish"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TELEGRAM SETTINGS */}
      {activeTab === 'telegram' && (
        <div className="max-w-2xl space-y-6">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-[#0D0D0F]">
                Telegram Bot va Kanal integratsiyasi
              </h2>
              <p className="text-sm text-zinc-600">
                Saytdan berilgan barcha buyurtmalar real vaqt rejimida ko‘rsatilgan Telegram kanalga yuboriladi.
                Bot kanalga xabar yozishi uchun uni kanalingizga <strong>Administrator</strong> sifatida qo‘shing.
              </p>
            </div>

            {tgStatus && (
              <div className="rounded-xl bg-[#F7F7F8] border border-zinc-200 p-4 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Bot Token holati:</span>
                  <span className="font-mono font-semibold text-[#0D0D0F]">
                    {tgStatus.hasToken ? tgStatus.maskedToken : 'Kiritilmagan'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Kanal ID:</span>
                  <span className="font-mono font-semibold text-[#0D0D0F]">
                    {tgStatus.channelId || 'Kiritilmagan'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Manba:</span>
                  <span className="font-semibold text-[#FF5500]">
                    {tgStatus.source === 'env'
                      ? 'Server muhiti (Secrets)'
                      : tgStatus.source === 'saved'
                      ? 'Admin panel orqali saqlangan'
                      : 'Sozlanmagan'}
                  </span>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveTelegram} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="tg-token" className="block text-xs font-semibold text-zinc-700">
                  Telegram Bot Token (yangilash uchun kiriting)
                </label>
                <input
                  id="tg-token"
                  type="password"
                  value={tgTokenInput}
                  onChange={(e) => setTgTokenInput(e.target.value)}
                  placeholder="Masalan: 1234567890:AA..."
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 font-mono text-sm focus:border-[#FF5500] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tg-channel" className="block text-xs font-semibold text-zinc-700">
                  Telegram Kanal ID
                </label>
                <input
                  id="tg-channel"
                  type="text"
                  required
                  value={tgChannelInput}
                  onChange={(e) => setTgChannelInput(e.target.value)}
                  placeholder="-1001234567890"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 font-mono text-sm focus:border-[#FF5500] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#0D0D0F] hover:bg-zinc-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Sozlamalarni saqlash
                </button>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  disabled={tgTesting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF5500] hover:bg-[#E04800] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{tgTesting ? 'Yuborilmoqda...' : 'Test xabar yuborish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
