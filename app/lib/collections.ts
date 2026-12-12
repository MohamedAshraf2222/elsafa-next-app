import type { Product } from "./types";
import { parsePrice } from "./utils";

// أقسام الصفحة الرئيسية. لإضافة قسم جديد: ضيف سطر هنا بس، وهيظهر في لوحة الأدمن والموقع.
export const COLLECTIONS = [
  { key: "sale", title: "تخفيضات", badge: "تخفيض", color: "#c2410c", blurb: "أسعار مخفضة لفترة محدودة" },
  { key: "bestseller", title: "الأكثر مبيعاً", badge: "الأكثر مبيعاً", color: "#b8893b", blurb: "اللي الناس بتطلبه أكتر" },
  { key: "clearance", title: "تصفيات", badge: "تصفية", color: "#7f1d1d", blurb: "آخر القطع بأسعار التصفية" },
  { key: "new", title: "وصل حديثاً", badge: "جديد", color: "#14352e", blurb: "أحدث ما وصل المصنع" },
] as const;

const PRIORITY: string[] = ["sale", "clearance", "bestseller", "new"];

export function discountPercent(price: number, old?: number | null) {
  if (!old || !price || old <= price) return 0;
  return Math.round((1 - price / old) * 100);
}

export const productDiscount = (p: Product) => discountPercent(parsePrice(p.price), p.old_price);

// المنتج بيدخل "تخفيضات" لو اتعلّم عليها، أو لو ليه سعر قبل التخفيض أكبر من سعره
export function inCollection(p: Product, key: string) {
  return (p.tags ?? []).includes(key) || (key === "sale" && productDiscount(p) > 0);
}

// الكلمة اللي بتظهر فوق صورة المنتج
export function badgeFor(p: Product): { label: string; color: string } | null {
  const tags = p.tags ?? [];
  const disc = productDiscount(p);
  const key = PRIORITY.find((k) => tags.includes(k) || (k === "sale" && disc > 0));
  if (!key) return null;
  const c = COLLECTIONS.find((x) => x.key === key)!;
  return { label: key === "sale" && disc > 0 ? `${c.badge} ${disc}%` : c.badge, color: c.color };
}
