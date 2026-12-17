import { parsePrice } from "./utils";

// كل أرقام العرض بتتحسب من منتجات العرض نفسه: عدد الأصناف، عدد القطع، قيمة المنتجات
// منفصلة، والتوفير. مفيش رقم مكتوب بالإيد، ومفيش رقم بيتشارك بين عرض وعرض.
// الملف ده نضيف (مش سيرفر ولا كاش) عشان يستخدم في السيرفر وفي الكلاينت.
export type OfferMath = { items: number; pieces: number; sum: number; price: number; saving: number; disc: number };

export function offerMath(priceRaw: number | string, comps: { unit: number; qty: number }[]): OfferMath {
  const raw = parsePrice(priceRaw);
  const price = Number.isFinite(raw) && raw > 0 ? raw : 0;
  const list = Array.isArray(comps) ? comps : [];
  const items = list.length;
  const pieces = list.reduce((t, c) => t + (Number(c.qty) || 0), 0);
  const sum = list.reduce((t, c) => t + (Number(c.unit) || 0) * (Number(c.qty) || 0), 0);
  // التوفير بيظهر بس لو المنتجات فعلًا أغلى من سعر العرض
  const saving = price > 0 && sum > price ? sum - price : 0;
  const disc = saving > 0 && sum > 0 ? Math.round((saving / sum) * 100) : 0;
  return { items, pieces, sum, price, saving, disc };
}
