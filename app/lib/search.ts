// بحث الكتالوج: توحيد الحروف العربية + تصحيح الغلطات من قاموس مبني على أسماء المنتجات نفسها.
// الملف ده نقي (من غير React) عشان يتستخدم في السيرفر (بناء الفهرس) وفي المتصفح (البحث أثناء الكتابة).

import { parsePrice } from "./utils";

export type SearchDoc = {
  id: number;
  name: string;
  code: string;   // كود المنتج = رقمه
  price: string;
  img: string;
  cat: string;
  norm: string;   // الاسم + القسم بعد التوحيد (متوافق مع نسخة الفهرس القديمة)
  nm?: string;    // الاسم لوحده بعد التوحيد
  ct?: string;    // القسم لوحده بعد التوحيد
  ds?: string;    // الوصف كامل بعد التوحيد
};

// النص اللي بنطابق عليه كل منتج، مقسوم ٣ أجزاء عشان الترتيب:
// الاسم الأول، وبعده القسم، وبعده الوصف. المطابقة نفسها زي الأول (الوصف داخل فيها)،
// الفرق إن اللي طابق في الاسم بيطلع قبل اللي طابق في الوصف بس.
export type MatchText = { nm: string; ct: string; ds: string };

export function matchText(d: SearchDoc): MatchText {
  if (d.nm !== undefined) return { nm: d.nm, ct: d.ct ?? "", ds: d.ds ?? "" };
  return { nm: d.norm ?? "", ct: "", ds: "" }; // فهرس قديم: بنطابق على اللي معانا
}

export function matchHay(t: MatchText): string {
  return `${t.nm} ${t.ct} ${t.ds}`;
}

// الكلمات القصيرة لازم تبدأ بيها كلمة حقيقية، وإلا «صفر» هتطابق جوه «أصفر»
// وترجع منتجات مالها علاقة. الكلمات الأطول بتفضل بالمطابقة الجزئية المعتادة.
export function tokenInHay(hay: string, tok: string): boolean {
  if (tok.length > 3) return hay.includes(tok);
  return hay
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .some((word) => stripAl(word).startsWith(tok));
}

// رتبة المطابقة: ٠ = كل الكلمات في الاسم، ١ = في الاسم أو القسم،
// ٢ = في الوصف كمان، ٣ = مش مطابق. الرقم ممكن يتحقق بطريقة تانية (كود/سعر) عن طريق fallback.
export function matchTier(tokens: string[], t: MatchText, fallback?: (tok: string) => boolean): number {
  const ok = (hay: string, tok: string) => tokenInHay(hay, tok) || (fallback ? fallback(tok) : false);
  if (!tokens.length) return 0;
  if (tokens.every((tok) => ok(t.nm, tok))) return 0;
  if (tokens.every((tok) => ok(`${t.nm} ${t.ct}`, tok))) return 1;
  if (tokens.every((tok) => ok(matchHay(t), tok))) return 2;
  return 3;
}

// ---------- طبقة موحّدة للبحث (الهيدر + الكتالوج) ----------

// العميل بيشوف الكود على الكارت وصفحة المنتج في شكل «elsafa-223» وبيكتبه كده،
// فبنحوّله لكود المنتج 223 قبل أي مطابقة. (مسافة أو شرطة أو حروف كابيتال، كله واحد)
export function queryTokens(raw: string): string[] {
  return tokenize(String(raw ?? "").replace(/elsafa[\s\-_]*(\d+)/gi, " $1 "));
}

// رتبة المطابقة النصية: -1 كود مطابق بالظبط، 0 الاسم، 1 الاسم+القسم، 2 الوصف، 3 مفيش مطابقة نصية.
export function textTier(tokens: string[], t: MatchText, code: string): number {
  if (!tokens.length) return 0;
  const num = (x: string) => /^\d+$/.test(x);
  if (tokens.every((tok) => num(tok) && code === tok)) return -1;
  const ok = (hay: string, tok: string) => tokenInHay(hay, tok) || (num(tok) && code.startsWith(tok));
  if (tokens.every((tok) => ok(t.nm, tok))) return 0;
  if (tokens.every((tok) => ok(`${t.nm} ${t.ct}`, tok))) return 1;
  if (tokens.every((tok) => ok(matchHay(t), tok))) return 2;
  return 3;
}

// قاموس كلمات من نصوص خام (أسماء المنتجات والأقسام) — للاقتراح «هل تقصد …؟»
export function vocabFromTexts(texts: string[]): Vocabulary {
  const v: Vocabulary = new Map();
  for (const t of texts) for (const w of tokenize(t)) v.set(w, (v.get(w) ?? 0) + 1);
  return v;
}

// اقتراح تصحيح للكلمة القريبة (فوطت → فوطة). بيرجع نص كامل أو null لو مفيش اقتراح.
export function suggestQuery(raw: string, vocab: Vocabulary): string | null {
  const tokens = queryTokens(raw);
  if (!tokens.length) return null;
  const fixed = tokens.map((t) => (/^\d+$/.test(t) ? t : correctWord(t, vocab) ?? t));
  return fixed.some((w, i) => w !== tokens[i]) ? fixed.join(" ") : null;
}

export type RankKey = { id: number; nm: string; ct: string; ds: string; code: string; price: number };
export type Ranked<T> = { item: T; tier: number };

// الترتيب الموحّد: كود بالظبط → اسم → قسم → وصف → سعر (آخر احتمال بس).
// لو أي منتج طابق بالكود أو الاسم، رتبة السعر مبتشتغلش خالص.
export function rankByQuery<T>(items: T[], raw: string, key: (i: T) => RankKey): Ranked<T>[] {
  const tokens = queryTokens(raw);
  if (!tokens.length) return [];
  type Row = Ranked<T> & { len: number; id: number };
  const hit: Row[] = [];
  const byPrice: Row[] = [];
  for (const it of items) {
    const k = key(it);
    const tier = textTier(tokens, { nm: k.nm, ct: k.ct, ds: k.ds }, k.code);
    if (tier <= 2) { hit.push({ item: it, tier, len: k.nm.length, id: k.id }); continue; }
    if (tokens.every((tok) => /^\d+$/.test(tok) && String(k.price).startsWith(tok))) {
      byPrice.push({ item: it, tier: 3, len: k.nm.length, id: k.id });
    }
  }
  // كود مطابق بالظبط = نتيجة واحدة بس. من غير كده كان بيلزق معاه أرقام بتبدأ بنفس الكود
  const exact = hit.filter((r) => r.tier === -1);
  const list = exact.length ? exact : hit.length ? hit : byPrice;
  return list.sort((a, b) => a.tier - b.tier || a.len - b.len || a.id - b.id).map(({ item, tier }) => ({ item, tier }));
}

export type SearchHit = { id: number; name: string; code: string; price: string; img: string; cat: string };

export type SearchResult = {
  hits: SearchHit[];
  total: number;
  corrected: string | null; // الكلمة اللي اتصلحت، لو البحث مانفعش غير بعد التصحيح
};

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

// توحيد: تشكيل وتطويل، أ إ آ → ا، ى → ي، ة → ه، أرقام عربية → لاتينية، علامات الترقيم → مسافة
export function normalizeArabic(input: string): string {
  return (input || "")
    .toLowerCase()
    .replace(/\u0640/g, "")
    .replace(TASHKEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// «ال» في أول الكلمة اختيارية: الكلمات بتتقارن من غيرها
export function stripAl(word: string): string {
  return word.length > 3 && word.startsWith("ال") ? word.slice(2) : word;
}

export function tokenize(text: string): string[] {
  const n = normalizeArabic(text);
  if (!n) return [];
  return n.split(" ").filter(Boolean).map(stripAl).filter(Boolean);
}

// مسافة التعديل المحدودة (Damerau-Levenshtein: حذف/إضافة/تبديل/تبديل حرفين متجاورين)
// بترجع max+1 لو الفرق أكبر من max. التبديل بين حرفين متجاورين بيتحسب خطوة واحدة،
// وده اللي بيخلي «دفيات» توصل لـ«دفايه».
export function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    let rowBest = Infinity;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2][j - 2] + 1); // تبديل حرفين متجاورين
      }
      d[i][j] = v;
      if (v < rowBest) rowBest = v;
    }
    if (rowBest > max) return max + 1;
  }
  return d[m][n];
}

// القاموس: كل كلمة في أسماء المنتجات + أسماء الأقسام. مبني من الداتا، فبيلحق أي منتج جديد لوحده.
export type Vocabulary = Map<string, number>;

export function buildVocabulary(docs: SearchDoc[]): Vocabulary {
  const vocab: Vocabulary = new Map();
  for (const d of docs) {
    for (const w of d.norm.split(" ")) {
      if (!w || w.length < 2) continue;
      vocab.set(w, (vocab.get(w) || 0) + 1);
    }
  }
  return vocab;
}

// أقرب كلمة في القاموس لكلمة مكتوبة غلط. مسافة 1 للكلمات القصيرة و2 للأطول.
export function correctWord(word: string, vocab: Vocabulary): string | null {
  if (!word) return null;
  if (vocab.has(word)) return null;
  if (word.length < 3) return null;
  const max = word.length >= 5 ? 2 : 1;
  let best: string | null = null;
  let bestD = max + 1;
  let bestFreq = -1;
  for (const [w, freq] of vocab) {
    if (Math.abs(w.length - word.length) > max) continue;
    // كلمة قصيرة صحيحة مش غلطة لمجرد إنها جزء من كلمة أطول: «صفر» مش تصحيحها «أصفر».
    if (word.length <= 3 && w !== word && w.includes(word)) continue;
    const d = editDistance(word, w, max);
    if (d <= max && (d < bestD || (d === bestD && freq > bestFreq))) {
      best = w; bestD = d; bestFreq = freq;
    }
  }
  return best;
}

export type CompiledIndex = { docs: SearchDoc[]; vocab: Vocabulary };

export function buildIndex(docs: SearchDoc[]): CompiledIndex {
  return { docs, vocab: buildVocabulary(docs) };
}

const isNumeric = (t: string) => /^\d+$/.test(t);

// البحث: كل كلمة في الاستعلام لازم تتحقق (AND) زي بحث الموقع الحالي.
// الرقم بيدوّر في كود المنتج، وأي كلمة تانية بتدوّر في الاسم والقسم، ولو ملقتهاش بتصلحها من القاموس.
export function search(index: CompiledIndex, rawQuery: string, limit = 8): SearchResult {
  const tokens = queryTokens(rawQuery);
  if (!tokens.length) return { hits: [], total: 0, corrected: null };

  const correctedWords: string[] = [];

  // المطابقة زي الأول بالظبط (الاسم + القسم + الوصف كله)، مع تصحيح الغلطات من القاموس.
  type T = { tok: string; test: (d: SearchDoc) => boolean };
  const tests: T[] = tokens.map((tok) => {
    if (isNumeric(tok)) {
      return { tok, test: (d) => d.code === tok || d.code.startsWith(tok) };
    }
    const direct = (d: SearchDoc) => tokenInHay(matchHay(matchText(d)), tok);
    if (index.docs.some(direct)) return { tok, test: direct };
    const fixed = correctWord(tok, index.vocab);
    if (fixed) {
      correctedWords.push(fixed);
      return { tok: fixed, test: (d) => tokenInHay(matchHay(matchText(d)), fixed) };
    }
    return { tok, test: direct };
  });

  const rankTokens = tests.map((t) => t.tok);
  let matched = index.docs.filter((d) => tests.every((t) => t.test(d)));

  // لو فيه كود مطابق بالظبط، هو لوحده اللي يظهر — مش معاه منتجات بتبدأ بنفس الرقم
  if (tokens.every(isNumeric)) {
    const exactCode = matched.filter((d) => tokens.every((t) => d.code === t));
    if (exactCode.length) matched = exactCode;
  }

  // آخر احتمال: السعر. بيشتغل بس لما البحث ملقاش لا كود ولا اسم (نفس قاعدة الكتالوج).
  if (!matched.length && tokens.every(isNumeric)) {
    const priceMatch = index.docs.filter((d) => {
      const pr = String(parsePrice(d.price));
      return /^\d+$/.test(pr) && tokens.every((t) => pr.startsWith(t));
    });
    if (priceMatch.length) matched = priceMatch;
  }

  // نفس ترتيب الكتالوج بالظبط: الرتبة، وبعدها الاسم الأقصر، وبعده الكود
  const scored = matched.map((d) => ({
    d,
    tier: textTier(rankTokens, matchText(d), d.code),
  })).sort((a, b) =>
    a.tier - b.tier || a.d.name.length - b.d.name.length || a.d.id - b.d.id
  );

  const hits: SearchHit[] = scored.slice(0, limit).map(({ d }) => ({
    id: d.id, name: d.name, code: d.code, price: d.price, img: d.img, cat: d.cat,
  }));

  // بنقول للمستخدم إننا صلّحنا الكلمة، وبس لما التصحيح هو اللي جاب النتايج فعلاً
  const corrected = correctedWords.length && matched.length ? correctedWords.join(" ") : null;

  return { hits, total: matched.length, corrected };
}
