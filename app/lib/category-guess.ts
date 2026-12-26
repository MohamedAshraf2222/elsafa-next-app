import { norm, titleOf } from "./utils";
import type { Product } from "./types";

// تخمين قسم المنتج من اسمه، لمنشورات تليجرام.
// الفكرة: بنتعلم من كتالوج أستاذ أودي نفسه — كل قسم عنده كلمات مميزة في أسماء منتجاته —
// وبنضيف عليها خريطة كلمات مصرية صغيرة للحالات اللي الاسم فيها مش زي الكتالوج.
// القاعدة الحاكمة: مبنقترحش قسم مش موجود في جدول المنتجات.

// كلمات مش بتدل على قسم: وحدات وأرقام وكلام بيتكرر في كل الأقسام
const STOP = new Set([
  "قطعه", "قطع", "عدد", "مقاس", "سم", "كود", "موديل", "لون", "الوان", "سعر", "السعر",
  "جم", "جنيه", "كبير", "صغير", "وسط", "جديد", "من", "في", "على", "مع", "او", "و", "ال",
  "الوانه", "نمره", "تقريبا", "شكل", "اشكال",
]);

// اختلافات رسم الكلمة الواحدة في الكتالوج (برنص/برنس زي ما أودي بيكتبهم)
const ALIAS: Record<string, string> = { "برنص": "برنس", "برانص": "برنس", "بشاكير": "بشكير", "فوط": "فوطه", "لحف": "لحاف", "بطاطين": "بطانيه" };

const tokenize = (s: string): string[] =>
  norm(s)
    .replace(/[^a-z\u0621-\u064a0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t) && !/^\d+$/.test(t))
    .map((t) => ALIAS[t] ?? t);

export type CategoryIndex = {
  cats: string[];
  per: Map<string, Map<string, number>>; // قسم → (كلمة → عدد منتجاته اللي فيها الكلمة)
  size: Map<string, number>; // عدد منتجات القسم
  df: Map<string, number>; // الكلمة → عدد المنتجات اللي فيها الكلمة في الكتالوج كله
  idf: Map<string, number>; // الكلمة النادرة وزنها أعلى
};

export function buildCategoryIndex(products: Product[]): CategoryIndex {
  const docs: { cat: string; tokens: Set<string> }[] = [];
  for (const p of products) {
    const cat = (p.category ?? "").trim();
    if (!cat) continue;
    docs.push({ cat, tokens: new Set(tokenize(titleOf(p.description))) });
  }
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.tokens) df.set(t, (df.get(t) ?? 0) + 1);
  const total = docs.length || 1;
  const idf = new Map<string, number>();
  for (const [t, n] of df) idf.set(t, Math.log(1 + total / (1 + n)));

  const per = new Map<string, Map<string, number>>();
  const size = new Map<string, number>();
  for (const d of docs) {
    size.set(d.cat, (size.get(d.cat) ?? 0) + 1);
    const m = per.get(d.cat) ?? new Map<string, number>();
    for (const t of d.tokens) m.set(t, (m.get(t) ?? 0) + 1);
    per.set(d.cat, m);
  }
  return { cats: [...per.keys()], per, size, df, idf };
}

// خريطة كلمات مصرية → اسم قسم حقيقي. أي هدف مش موجود في الجدول بيتشال تلقائياً.
// (مفيش قسم للمخد في الكتالوج، فمفيش تحويل ليه.)
const KEYWORDS: Record<string, string[]> = {
  "دفاي": ["دفايه"], "دفايات": ["دفايه"], "دفايه": ["دفايه"],
  "لحاف": ["لحاف"], "لحف": ["لحاف"], "لحفه": ["لحاف"],
  "بطاني": ["بطانيه"], "بطانيه": ["بطانيه"], "بطاطين": ["بطانيه"],
  "كوفرت": ["كوفرته فايبر", "كوفرته بيكا"], "كفرت": ["كوفرته فايبر", "كوفرته بيكا"],
  "كوفرته": ["كوفرته فايبر", "كوفرته بيكا"], "فايبر": ["كوفرته فايبر"], "بيكا": ["كوفرته بيكا"],
  "ملاء": ["طقم سرير"], "ملاي": ["طقم سرير"], "ملايه": ["طقم سرير"], "شرشف": ["طقم سرير"],
  "فوط": ["فوطه"], "فوطة": ["فوطه"], "فوطه": ["فوطه"],
  "تواليت": ["فوطه تواليت ومطبخ"], "مطبخ": ["فوطه تواليت ومطبخ"],
  "برنص": ["برنس وبشكير"], "برانس": ["برنس وبشكير"],
  "بشكير": ["بشكير", "برنس وبشكير"], "شكير": ["بشكير", "برنس وبشكير"], "بشاكير": ["بشكير", "برنس وبشكير"],
  "مفرش": ["مفرش سوفت", "مفرش قطيفه"], "سوفت": ["مفرش سوفت"], "قطيفه": ["مفرش قطيفه"],
  "طقم": ["طقم سرير"], "مطبوع": ["طقم مطبوع"], "سرير": ["طقم سرير"],
};

// بنطابق هدف الخريطة على قسم حقيقي: نفس الاسم، أو قسم اسمه بيحتوي الهدف
const resolveCat = (target: string, cats: string[]): string | null => {
  const t = norm(target);
  const exact = cats.find((c) => norm(c) === t);
  if (exact) return exact;
  const inside = cats.find((c) => norm(c).includes(t));
  return inside ?? null;
};

export type Guess = { category: string; source: "name" | "keyword" | "channel" | "none"; why: string };

export function guessCategory(
  input: { name?: string; caption?: string; channel?: string },
  index: CategoryIndex,
  categories: string[]
): Guess {
  const cats = categories.filter(Boolean);
  const raw = (input.name?.trim() || titleOf(input.caption ?? "")).trim();
  const nameNorm = norm(raw);
  const tokens = tokenize(raw);

  // ١) الاسم: لكل كلمة في الاسم، نشوف الكلمة دي مركّزة في أنهي قسم (purity)، ونضرب في وزن ندرتها.
  // «تواليت» مثلاً كلها في قسم واحد فوزنها عالي هناك، و«فوطه» منتشرة على قسمين فوزنها متقسم.
  let best: { cat: string; score: number; hits: string[] } | null = null;
  for (const cat of index.cats) {
    if (!cats.includes(cat)) continue;
    const m = index.per.get(cat);
    if (!m) continue;
    let score = 0;
    const weighted: { t: string; w: number }[] = [];
    for (const t of tokens) {
      const n = m.get(t);
      if (!n) continue;
      const all = index.df.get(t) ?? n;
      // الكلمة اللي ظاهرة مرة أو مرتين غالباً اسم موديل، مش دليل على قسم
      if (all < 3) continue;
      const purity = n / all;
      const w = Math.min(index.idf.get(t) ?? 0, 2.5) * purity;
      score += w;
      if (w > 0.5) weighted.push({ t, w });
    }
    const catTokens = tokenize(cat);
    // اسم القسم مكتوب في الاسم؟ بنكسب بنسبة كلمات القسم اللي ظاهرة، فالقسم الأطول بيفضل لو كلماته موجودة
    if (catTokens.length && catTokens.every((t) => nameNorm.includes(t))) {
      score += 1.5;
    } else if (nameNorm.includes(norm(cat))) {
      score += 1;
    }
    // للتوضيح بس: كلمات القسم نفسها الأول، وبعدها أقوى الكلمات
    weighted.sort((a, b) => b.w - a.w);
    const named = weighted.filter((x) => catTokens.includes(x.t)).map((x) => x.t);
    const hits = named.length ? named.slice(0, 3) : weighted.slice(0, 2).map((x) => x.t);
    if (score > (best?.score ?? 0)) best = { cat, score, hits };
  }
  // قسم اسمه جوه اسم قسم تاني (فوطه ⊂ فوطه تواليت ومطبخ): لو كلمة القسم الأطول موجودة في الاسم، الأطول بيكسب
  if (best) {
    const shorter = norm(best.cat);
    for (const cat of cats) {
      const longer = norm(cat);
      if (longer === shorter || !longer.includes(shorter)) continue;
      const extra = tokenize(cat).filter((t) => !tokenize(best!.cat).includes(t));
      if (extra.length && extra.some((t) => tokens.includes(t))) { best = { cat, score: best.score + 1.5, hits: [...best.hits, ...extra] }; break; }
    }
  }
  if (best && best.score >= 1.2) {
    const why = best.hits.length ? `من الاسم: ${best.hits.slice(0, 3).join("، ")}` : `من الاسم: ${best.cat}`;
    return { category: best.cat, source: "name", why };
  }

  // ٢) خريطة الكلمات المصرية
  for (const t of tokens) {
    const targets = KEYWORDS[t];
    if (!targets) continue;
    for (const target of targets) {
      const cat = resolveCat(target, cats);
      if (cat) return { category: cat, source: "keyword", why: `من الكلمة: ${t}` };
    }
  }

  // ٣) اسم القناة بين قوسين زي الأول
  const channel = (input.channel ?? "").trim();
  const inner = channel.match(/[(（]([^)）]+)[)）]/)?.[1]?.trim();
  const fromChannel = inner || channel;
  if (fromChannel) {
    const known = cats.find((c) => norm(c) === norm(fromChannel));
    if (known) return { category: known, source: "channel", why: "من اسم القناة" };
  }

  return { category: "", source: "none", why: "" };
}
