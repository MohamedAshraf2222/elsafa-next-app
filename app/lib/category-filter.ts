import type { Product } from "./types";
import { norm, parsePrice } from "./utils";

// عدد المنتجات في صفحة القسم الواحدة. السيرفر بيرندر الصفحة دي كاملة في الـHTML،
// وكل صفحة ليها لينك حقيقي (?page=N) عشان جوجل يقدر يمشي على كل منتجات القسم.
export const PER_PAGE = 24;

export type SortKey = "new" | "asc" | "desc";

export type Filters = { q: string; min: string; max: string; sort: SortKey; pieces: string; size: string };

export const NO_FILTERS: Filters = { q: "", min: "", max: "", sort: "new", pieces: "", size: "" };

// المقاسات وعدد القطع بتتقرا من نص المنتج نفسه، فالفلاتر بتظهر بس بالقيم اللي موجودة فعلاً في القسم
export const SIZE_WORDS: { key: string; label: string; match: RegExp }[] = [
  { key: "big", label: "كبير", match: /كبير/ },
  { key: "kids", label: "أطفال", match: /اطفال|أطفال/ },
  { key: "single", label: "مفرد", match: /مفرد/ },
];

export const piecesOfTitle = (t: string) => {
  const m = norm(t).match(/(\d{1,2})\s*قطع/);
  return m ? Number(m[1]) : 0;
};

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[0] ?? "") : (v ?? "")).trim();

export function filtersFrom(sp: RawParams): Filters {
  const sort = one(sp.sort);
  const pieces = one(sp.pieces);
  const size = one(sp.size);
  return {
    q: one(sp.q),
    min: one(sp.min),
    max: one(sp.max),
    sort: sort === "asc" || sort === "desc" ? sort : "new",
    // المقاس وعدد القطع اختيار واحد بس: لو اللينك جاي بالاتنين (لينك قديم) بنخلّي المقاس
    // ونشيل عدد القطع. الـmiddleware بيعمل 301 لنفس اللينك النضيف، وده حزام أمان لو الـmiddleware ماشتغلش.
    pieces: size ? "" : pieces,
    size,
  };
}

export const hasFilters = (f: Filters) =>
  Boolean(f.q || f.min || f.max || f.pieces || f.size || f.sort !== "new");

export function pageFrom(sp: RawParams): number {
  const n = Number(one(sp.page));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

// نفس منطق الفلترة اللي كان في الكلاينت، بس على السيرفر عشان الصفحة تترندر كاملة
export function applyFilters(items: Product[], f: Filters): Product[] {
  const tokens = norm(f.q).split(" ").filter(Boolean);
  const min = f.min ? parsePrice(f.min) : NaN;
  const max = f.max ? parsePrice(f.max) : NaN;
  const list = items.filter((p) => {
    const price = parsePrice(p.price);
    if ((Number.isFinite(min) || Number.isFinite(max)) && !(price > 0)) return false;
    if (price < min || price > max) return false;
    if (f.pieces && piecesOfTitle(p.description.split("|")[0] ?? "") !== Number(f.pieces)) return false;
    if (f.size) {
      const word = SIZE_WORDS.find((s) => s.key === f.size);
      if (word && !word.match.test(norm(p.description))) return false;
    }
    return tokens.every((t) => norm(p.description).includes(t));
  });
  if (f.sort === "asc" || f.sort === "desc") {
    list.sort((a, b) => {
      const ap = parsePrice(a.price);
      const bp = parsePrice(b.price);
      const an = !(ap > 0);
      const bn = !(bp > 0);
      if (an || bn) return an === bn ? 0 : an ? 1 : -1;
      return f.sort === "asc" ? ap - bp : bp - ap;
    });
  }
  return list;
}

// عدّادات الشيبس: المقاس وعدد القطع بقوا اختيار واحد بس في المرة (من مجموعة واحدة)،
// فكل شيب بيتحسب على النتيجة بعد البحث والسعر والترتيب بس — يعني الرقم اللي على الشيب
// هو بالظبط عدد المنتجات اللي هيظهر لما تدوس عليه.
export function facetsFor(items: Product[], f: Filters) {
  const base = applyFilters(items, { ...f, pieces: "", size: "" });

  const pieces = new Map<number, number>();
  for (const p of base) {
    const n = piecesOfTitle(p.description.split("|")[0] ?? "");
    if (n > 0) pieces.set(n, (pieces.get(n) ?? 0) + 1);
  }
  const sizes = new Map<string, number>();
  for (const p of base) {
    const t = norm(p.description);
    for (const s of SIZE_WORDS) if (s.match.test(t)) sizes.set(s.key, (sizes.get(s.key) ?? 0) + 1);
  }
  return {
    pieces: [...pieces.entries()].sort((a, b) => a[0] - b[0]) as [number, number][],
    // من غير RegExp — الكلاينت بياخد القيم بس
    sizes: SIZE_WORDS.filter((s) => (sizes.get(s.key) ?? 0) > 0).map((s) => ({ key: s.key, label: s.label, count: sizes.get(s.key) ?? 0 })),
  };
}

// لينك صفحة: الصفحة الأولى من غير فلاتر = المسار النضيف، وأي حاجة تانية بتبقى في الكويري
export function pageHref(basePath: string, f: Filters, page: number): string {
  const u = new URLSearchParams();
  if (f.q) u.set("q", f.q);
  if (f.min) u.set("min", f.min);
  if (f.max) u.set("max", f.max);
  if (f.sort !== "new") u.set("sort", f.sort);
  if (f.pieces) u.set("pieces", f.pieces);
  if (f.size) u.set("size", f.size);
  if (page > 1) u.set("page", String(page));
  const qs = u.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

// شريط الصفحات: ٣ أرقام بس — الصفحة الحالية واللي قبلها واللي بعدها،
// ومقصوصين على مدى الصفحات. «…» بتظهر بس لو فيه صفحات مقطوعة فعلاً في الناحية دي.
// ١ من ٩ → ١ ٢ ٣ … | ٥ من ٩ → … ٤ ٥ ٦ … | ٩ من ٩ → … ٧ ٨ ٩
export function pageWindow(page: number, pages: number): (number | "gap")[] {
  if (pages <= 1) return [1];
  if (pages <= 3) return Array.from({ length: pages }, (_, i) => i + 1);
  const start = Math.min(Math.max(page - 1, 1), pages - 2);
  const out: (number | "gap")[] = [];
  if (start > 1) out.push("gap");
  for (let n = start; n <= start + 2; n++) out.push(n);
  if (start + 2 < pages) out.push("gap");
  return out;
}
