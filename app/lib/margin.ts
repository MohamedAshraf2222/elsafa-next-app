// حسابات الربح والتكلفة. دوال بحتة (بدون Supabase) عشان تتختبر بسهولة.
// قاعدة واحدة مهمة: تكلفة مش متسجلة = null، مش صفر. مفيش ربح 100% ومفيش هامش وهمي.
import type { Product, Bundle } from "./types";
import { parsePrice } from "./utils";

export type Costs = Record<number, number | null | undefined>;

export const costOf = (costs: Costs, id: number): number | null => {
  const raw = costs[id];
  if (raw === null || raw === undefined) return null;
  const n = typeof raw === "number" ? raw : parsePrice(String(raw));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

const pct = (profit: number, price: number) => (price > 0 ? (profit / price) * 100 : null);

export type Row = { id: number; name: string; category: string; price: number; cost: number | null; profit: number | null; pct: number | null; markup: number | null };

export function productMargin(p: Product, costs: Costs): Row {
  const price = parsePrice(p.price);
  const cost = costOf(costs, p.id);
  const profit = cost === null || !Number.isFinite(price) ? null : price - cost;
  return { id: p.id, name: p.description.split("|")[0].trim(), category: p.category, price, cost, profit, pct: profit === null ? null : pct(profit, price), markup: profit === null || !cost ? null : (profit / cost) * 100 };
}

export function coverage(products: Product[], costs: Costs) {
  const withCost = products.filter((p) => costOf(costs, p.id) !== null).length;
  return { total: products.length, withCost, missing: products.length - withCost };
}

export function categoryMargins(products: Product[], costs: Costs) {
  const map = new Map<string, { category: string; products: number; withCost: number; avgPct: number | null; avgProfit: number | null; avgMarkup: number | null }>();
  for (const p of products) {
    const m = productMargin(p, costs);
    const e = map.get(p.category) ?? { category: p.category, products: 0, withCost: 0, avgPct: null, avgProfit: null, avgMarkup: null };
    e.products++;
    if (m.pct !== null && m.profit !== null) {
      e.withCost++;
      e.avgPct = ((e.avgPct ?? 0) * (e.withCost - 1) + m.pct) / e.withCost;
      e.avgProfit = ((e.avgProfit ?? 0) * (e.withCost - 1) + m.profit) / e.withCost;
      if (m.markup !== null) e.avgMarkup = ((e.avgMarkup ?? 0) * (e.withCost - 1) + m.markup) / e.withCost;
    }
    map.set(p.category, e);
  }
  return [...map.values()].sort((a, b) => (b.avgPct ?? -1) - (a.avgPct ?? -1));
}

export type BundleMargin = { id: number; title: string; price: number; piecesCost: number | null; missing: number; profit: number | null; pct: number | null; markup: number | null; pieces: number };

export function bundleMargin(b: Bundle, products: Product[], costs: Costs): BundleMargin {
  const byId = new Map(products.map((p) => [p.id, p]));
  let piecesCost: number | null = 0, missing = 0, pieces = 0;
  for (const it of b.product_items ?? []) {
    const p = byId.get(Number(it.id));
    const c = costOf(costs, Number(it.id));
    const qty = Math.max(1, Number(it.qty) || 1);
    pieces += qty;
    if (!p || c === null) { missing++; piecesCost = null; continue; }
    if (piecesCost !== null) piecesCost += c * qty;
  }
  const price = parsePrice(b.price);
  const profit = piecesCost === null || !Number.isFinite(price) ? null : price - piecesCost;
  return { id: b.id, title: b.title, price, piecesCost, missing, profit, pct: profit === null ? null : pct(profit, price), markup: profit === null || !piecesCost ? null : (profit / piecesCost) * 100, pieces };
}

// الربح الحقيقي من الطلبات: بنستخدم السعر اللي اتسجل في الطلب نفسه (سعر البيع الفعلي)
export type OrderLike = { items: { id?: number; qty?: number; price?: number }[] | null; status?: string };
export function realizedMargin(orders: OrderLike[], costs: Costs) {
  let revenue = 0, cost = 0, missingRevenue = 0, knownRevenue = 0;
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    for (const it of o.items ?? []) {
      const qty = Number(it.qty) || 0;
      const price = Number(it.price) || 0;
      const line = qty * price;
      const c = it.id !== undefined ? costOf(costs, Number(it.id)) : null;
      revenue += line;
      if (c === null) { missingRevenue += line; continue; }
      cost += c * qty;
      knownRevenue += line;
    }
  }
  const profit = knownRevenue - cost;
  return { revenue, knownRevenue, cost, profit, pct: knownRevenue > 0 ? (profit / knownRevenue) * 100 : null, markup: cost > 0 ? (profit / cost) * 100 : null, missingRevenue };
}
