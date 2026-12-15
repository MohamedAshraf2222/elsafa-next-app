import type { Product } from "../../lib/types";
import { norm, parsePrice } from "../../lib/utils";

// شكل صف الطلب كما في جدول orders
export type OrderItem = { id?: number; name?: string; category?: string; qty?: number; price?: number };
export type OrderRow = {
  number: string; created_at: string; customer_name: string; governorate: string | null;
  items: OrderItem[] | null; total: number | string; status: string; payment_method: string | null; whatsapp_sent_at: string | null;
};

export const STATUS_LABEL: Record<string, string> = { new: "جديد", confirmed: "متأكد", shipped: "اتشحن", delivered: "اتسلّم", cancelled: "ملغي" };
export const PAYMENT_LABEL: Record<string, string> = { cod: "كاش عند الاستلام", instapay: "إنستاباي", vodafone: "فودافون كاش", vodafone_cash: "فودافون كاش" };

export type Ranked = { label: string; value: number; sub?: string };
export type Alert = { tone: "warn" | "info"; text: string; href?: string };
export type Dashboard = {
  days: { key: string; label: string; revenue: number; orders: number }[];
  revenue: number; revenuePrev: number; orders: number; ordersPrev: number; aov: number; aovPrev: number;
  newOrders: number; unsentWhatsapp: number;
  statuses: Ranked[]; topProducts: Ranked[]; topCategories: Ranked[]; governorates: Ranked[]; payments: Ranked[];
  catalog: { total: number; categories: number; noImage: number; noPrice: number; duplicateNames: number; duplicateProducts: number; addedWeek: number };
  recent: OrderRow[]; alerts: Alert[];
};

const DAY = 86_400_000;
const cairoDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }); // YYYY-MM-DD
const num = (v: unknown) => { const n = typeof v === "number" ? v : parsePrice(String(v ?? "")); return Number.isFinite(n) ? n : 0; };
const pct = (cur: number, prev: number) => (prev > 0 ? ((cur - prev) / prev) * 100 : null);
export const trendOf = pct;

function rank(map: Map<string, { value: number; sub?: number }>, n = 6, subFmt?: (s: number) => string): Ranked[] {
  return [...map.entries()].sort((a, b) => b[1].value - a[1].value).slice(0, n).map(([label, v]) => ({ label, value: v.value, sub: v.sub !== undefined && subFmt ? subFmt(v.sub) : undefined }));
}

export function buildDashboard(products: Product[], orders: OrderRow[], now = new Date()): Dashboard {
  const t = now.getTime();
  const valid = (o: OrderRow) => o.status !== "cancelled";
  const cur = orders.filter((o) => new Date(o.created_at).getTime() >= t - 30 * DAY);
  const prev = orders.filter((o) => { const x = new Date(o.created_at).getTime(); return x < t - 30 * DAY && x >= t - 60 * DAY; });
  const sum = (a: OrderRow[]) => a.filter(valid).reduce((s, o) => s + num(o.total), 0);
  const cnt = (a: OrderRow[]) => a.filter(valid).length;

  // المبيعات اليومية (آخر 30 يوم بتوقيت القاهرة)
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(t - (29 - i) * DAY);
    return { key: cairoDay(d), label: d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", timeZone: "Africa/Cairo" }), revenue: 0, orders: 0 };
  });
  const byKey = new Map(days.map((d) => [d.key, d]));
  for (const o of cur.filter(valid)) { const d = byKey.get(cairoDay(new Date(o.created_at))); if (d) { d.revenue += num(o.total); d.orders++; } }

  const catOf = new Map(products.map((p) => [p.id, p.category])); // الطلبات مبتحفظش القسم، فبنجيبه من الكتالوج
  const products_ = new Map<string, { value: number; sub: number }>();
  const cats = new Map<string, { value: number }>();
  for (const o of cur.filter(valid)) for (const it of o.items ?? []) {
    const q = num(it.qty) || 1, rev = q * num(it.price), name = (it.name ?? "منتج").split("|")[0].trim();
    const k = it.id !== undefined ? `${it.id}::${name}` : name;
    const p = products_.get(k) ?? { value: 0, sub: 0 }; p.value += rev; p.sub += q; products_.set(k, p);
    const ck = it.category || (it.id !== undefined ? catOf.get(it.id) : undefined) || "غير مصنّف"; const c = cats.get(ck) ?? { value: 0 }; c.value += rev; cats.set(ck, c);
  }
  const govs = new Map<string, { value: number }>(), pays = new Map<string, { value: number }>(), sts = new Map<string, { value: number }>();
  for (const o of cur) {
    const s = sts.get(o.status) ?? { value: 0 }; s.value++; sts.set(o.status, s);
    if (!valid(o)) continue;
    const g = o.governorate || "غير محدد"; (govs.get(g) ?? govs.set(g, { value: 0 }).get(g)!).value++;
    const pm = o.payment_method || "cod"; (pays.get(pm) ?? pays.set(pm, { value: 0 }).get(pm)!).value++;
  }
  const topProducts = rank(products_, 6, (q) => `${q} قطعة`).map((r) => ({ ...r, label: r.label.split("::")[1] ?? r.label }));

  // صحة الكتالوج
  const titles = new Map<string, number>();
  for (const p of products) { const k = norm(p.description.split("|")[0]); titles.set(k, (titles.get(k) ?? 0) + 1); }
  const dup = [...titles.values()].filter((n) => n > 1);
  const catalog = {
    total: products.length,
    categories: new Set(products.map((p) => p.category)).size,
    noImage: products.filter((p) => !p.images?.length).length,
    noPrice: products.filter((p) => !(parsePrice(p.price) > 0)).length,
    duplicateNames: dup.length,
    duplicateProducts: dup.reduce((s, n) => s + n, 0),
    addedWeek: products.filter((p) => p.created_at && new Date(p.created_at).getTime() >= t - 7 * DAY).length,
  };

  const newOrders = orders.filter((o) => o.status === "new").length;
  const unsentWhatsapp = orders.filter((o) => o.status === "new" && !o.whatsapp_sent_at).length;
  const alerts: Alert[] = [];
  if (newOrders) alerts.push({ tone: "warn", text: `${newOrders} طلب جديد مستني التأكيد`, href: "/admin/sales" });
  if (unsentWhatsapp) alerts.push({ tone: "warn", text: `${unsentWhatsapp} طلب العميل ما بعتوش على واتساب (محتاج متابعة)`, href: "/admin/sales" });
  if (catalog.noImage) alerts.push({ tone: "info", text: `${catalog.noImage} منتج من غير صور` });
  if (catalog.noPrice) alerts.push({ tone: "info", text: `${catalog.noPrice} منتج سعره صفر أو ناقص` });
  if (catalog.duplicateNames) alerts.push({ tone: "info", text: `${catalog.duplicateProducts} منتج بأسماء مكررة (${catalog.duplicateNames} اسم)، وده بيضعف الظهور في جوجل` });

  const revenue = sum(cur), orders_ = cnt(cur), revenuePrev = sum(prev), ordersPrev = cnt(prev);
  return {
    days, revenue, revenuePrev, orders: orders_, ordersPrev,
    aov: orders_ ? revenue / orders_ : 0, aovPrev: ordersPrev ? revenuePrev / ordersPrev : 0,
    newOrders, unsentWhatsapp,
    statuses: ["new", "confirmed", "shipped", "delivered", "cancelled"].map((k) => ({ label: STATUS_LABEL[k], value: sts.get(k)?.value ?? 0 })),
    topProducts, topCategories: rank(cats), governorates: rank(govs),
    payments: rank(pays).map((r) => ({ ...r, label: PAYMENT_LABEL[r.label] ?? r.label })),
    catalog, recent: orders.slice(0, 8), alerts,
  };
}
