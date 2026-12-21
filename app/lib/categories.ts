import type { Product } from "./types";
import { parsePrice } from "./utils";

// اسم القسم في الرابط: "طقم سرير" -> /category/طقم-سرير
export const categorySlug = (name: string) => name.trim().replace(/\s+/g, "-");
export const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

// صياغة بحثية لكل قسم (الجمع اللي الناس بتكتبه في جوجل) + فقرة تعريف قصيرة. قسم جديد من غير إدخال هنا بيشتغل بالاسم نفسه.
// الاسم اللي بيظهر في الموقع بيقابل الكلمة اللي الناس بتكتبها في جوجل.
// "فوط" لوحدها الناس بتدور بها على الفوط الصحية، و"دفايات" لوحدها على دفايات الكهرباء،
// فبنكتب الكلمة كاملة: فوط حمام، دفايات سرير.
const INFO: Record<string, { label: string; intro: string }> = {
  "فوطه": { label: "فوط حمام", intro: "فوط حمام قطنية وأطقم فوط بمقاسات وألوان متعددة بسعر المصنع، مناسبة للاستخدام اليومي وتجهيز العرائس." },
  "طقم سرير": { label: "أطقم سرير", intro: "أطقم سرير للكبار والأطفال بمقاسات وتصميمات متنوعة، بسعر المصنع وبالجملة والقطاعي." },
  "دفايه": { label: "دفايات سرير", intro: "دفايات سرير بمقاسات مختلفة وتصميمات متنوعة للشتا، بسعر المصنع وشحن لكل المحافظات." },
  "لحاف": { label: "لحاف", intro: "لحاف للكبار والأطفال بمقاسات وتصميمات مختلفة، بسعر المصنع من المحلة الكبرى." },
  "كوفرته فايبر": { label: "كوفرتات فايبر", intro: "كوفرتات فايبر للكبار والأطفال بتصميمات متعددة، بسعر المصنع وشحن لكل المحافظات." },
  "بطانيه": { label: "بطاطين", intro: "بطاطين بمقاسات وأوزان مختلفة للكبار والأطفال، بسعر المصنع وبالجملة." },
  "مفرش سوفت": { label: "مفارش سرير سوفت", intro: "مفارش سرير سوفت بتصميمات وألوان متنوعة، بسعر المصنع من المحلة الكبرى." },
  "كوفرته بيكا": { label: "كوفرتات بيكا", intro: "كوفرتات بيكا بتصميمات متنوعة، بسعر المصنع وشحن لكل المحافظات." },
  "برنس وبشكير": { label: "برانس وبشاكير", intro: "برانس حمام وبشاكير قطن بأحجام وتصميمات مختلفة، بسعر المصنع وبالجملة." },
  "فوطه تواليت ومطبخ": { label: "فوط تواليت ومطبخ", intro: "فوط تواليت وفوط مطبخ بأطقم مختلفة وبسعر المصنع، للاستخدام اليومي وتجهيز العرائس." },
  "مفرش قطيفه": { label: "مفارش سرير قطيفة", intro: "مفارش سرير قطيفة بتصميمات وألوان متنوعة، بسعر المصنع من المحلة الكبرى." },
  "طقم مطبوع": { label: "أطقم مطبوعة", intro: "أطقم سرير مطبوعة بتصميمات وألوان متنوعة، بسعر المصنع وبالجملة." },
  "بشكير": { label: "بشاكير", intro: "بشاكير قطن بأحجام وتصميمات مختلفة، بسعر المصنع وبالجملة." },
};

export const categoryInfo = (name: string) =>
  INFO[name] ?? { label: name, intro: `${name} بتصميمات متنوعة وبسعر المصنع، وشحن لكل المحافظات.` };

export type Cat = { name: string; slug: string; label: string; intro: string; count: number; min: number; max: number; cover: string; items: Product[] };

export function categoriesOf(products: Product[]): Cat[] {
  const map = new Map<string, Cat>();
  for (const p of products) {
    if (!p.category) continue;
    const price = parsePrice(p.price);
    const c = map.get(p.category) ?? { name: p.category, slug: categorySlug(p.category), ...categoryInfo(p.category), count: 0, min: Infinity, max: 0, cover: "", items: [] };
    c.count++; c.items.push(p);
    if (Number.isFinite(price) && price > 0) { c.min = Math.min(c.min, price); c.max = Math.max(c.max, price); }
    if (!c.cover && p.images?.[0]) c.cover = p.images[0];
    map.set(p.category, c);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}
