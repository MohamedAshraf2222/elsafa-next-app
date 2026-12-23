// بحث الكتالوج: توحيد الحروف العربية + تصحيح الغلطات من قاموس مبني على أسماء المنتجات نفسها.
// الملف ده نقي (من غير React) عشان يتستخدم في السيرفر (بناء الفهرس) وفي المتصفح (البحث أثناء الكتابة).

export type SearchDoc = {
  id: number;
  name: string;
  code: string;   // كود المنتج = رقمه
  price: string;
  img: string;
  cat: string;
  norm: string;   // الاسم + القسم بعد التوحيد
};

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
  const tokens = tokenize(rawQuery);
  if (!tokens.length) return { hits: [], total: 0, corrected: null };

  const correctedWords: string[] = [];

  type T = { test: (d: SearchDoc) => boolean };
  const tests: T[] = tokens.map((tok) => {
    if (isNumeric(tok)) {
      return { test: (d) => d.code === tok || d.code.startsWith(tok) };
    }
    const direct = (d: SearchDoc) => d.norm.includes(tok);
    if (index.docs.some(direct)) return { test: direct };
    const fixed = correctWord(tok, index.vocab);
    if (fixed) {
      correctedWords.push(fixed);
      return { test: (d) => d.norm.includes(fixed) };
    }
    return { test: direct };
  });

  const matched = index.docs.filter((d) => tests.every((t) => t.test(d)));

  // الترتيب: مطابقة الكود بالظبط الأول، وبعده الاسم الأقصر (أقرب للكلمة المكتوبة)، وبعده الكود
  const scored = matched.map((d) => ({
    d,
    codeExact: tokens.some((t) => isNumeric(t) && d.code === t) ? 0 : 1,
    len: d.name.length,
  })).sort((a, b) => a.codeExact - b.codeExact || a.len - b.len || a.d.id - b.d.id);

  const hits: SearchHit[] = scored.slice(0, limit).map(({ d }) => ({
    id: d.id, name: d.name, code: d.code, price: d.price, img: d.img, cat: d.cat,
  }));

  // بنقول للمستخدم إننا صلّحنا الكلمة، وبس لما التصحيح هو اللي جاب النتايج فعلاً
  const corrected = correctedWords.length && matched.length ? correctedWords.join(" ") : null;

  return { hits, total: matched.length, corrected };
}
