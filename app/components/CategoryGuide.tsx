import Link from "next/link";
import { cache } from "react";
import FaqItem from "./FaqItem";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";
import { piecesOfTitle } from "../lib/category-filter";
import { norm, parsePrice, titleOf } from "../lib/utils";
import type { Product } from "../lib/types";

// بلوك محتوى أسفل شبكة المنتجات لكل قسم. كل رقم هنا محسوب من كتالوج القسم نفسه
// (عدد الموديلات، مدى السعر، عدد الموديلات في كل طقم/ماركة، المقاسات) — مفيش رقم مكتوب
// بالإيد ومفيش كلام عن حاجة مش موجودة في المنتجات. البانر والعنوان والشبكة مالهمش دعوة بالملف ده.
type Props = { slug: string; label: string; count: number; min: number; max: number };

const n = (v: number) => v.toLocaleString("en-US");
const money = (v: number) => `${n(v)} ج.م`;

const chip = "px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold";

// ===== أرقام الكتالوج: كل اللي تحت بيتحسب من منتجات القسم وقت الرندر =====
type Bucket = { count: number; min: number; max: number };

// عدد الموديلات بصيغة عربية سليمة: 1 → موديل واحد، 2 → موديلين، 3–10 → موديلات، 11+ → موديل
const models = (c: number) => (c === 1 ? "موديل واحد" : c === 2 ? "موديلين" : c <= 10 ? `${c} موديلات` : `${c} موديل`);

function bucketOf(items: Product[]): Bucket {
  const b: Bucket = { count: 0, min: Infinity, max: 0 };
  for (const p of items) {
    b.count++;
    const v = parsePrice(p.price);
    if (Number.isFinite(v) && v > 0) {
      if (v < b.min) b.min = v;
      if (v > b.max) b.max = v;
    }
  }
  return b;
}

const hasPrice = (b: Bucket) => Number.isFinite(b.min) && b.max > 0;
// «بـ985 ج.م» للموديل الواحد بنفس السعر، و«من 320 إلى 820 ج.م» لمدى سعر
const span = (b: Bucket) => (!hasPrice(b) ? "" : b.min === b.max ? `بـ${money(b.min)}` : `من ${money(b.min)} إلى ${money(b.max)}`);
// «12 موديل، من 385 إلى 2,620 ج.م»
const modelsWithSpan = (b: Bucket) => (hasPrice(b) ? `${models(b.count)}، ${span(b)}` : models(b.count));

// عدد القطع بيتقرا من اسم المنتج بنفس دالة الفلاتر، فالشيبس والبلوك بيحسبوا نفس الحاجة
type SetBucket = Bucket & { pieces: number; items: Product[] };
function setsOf(items: Product[]): SetBucket[] {
  const m = new Map<number, Product[]>();
  for (const p of items) {
    const k = piecesOfTitle(titleOf(p.description));
    if (!k) continue;
    const list = m.get(k);
    if (list) list.push(p);
    else m.set(k, [p]);
  }
  return [...m.entries()]
    .map(([pieces, list]) => ({ pieces, items: list, ...bucketOf(list) }))
    .sort((a, b) => b.count - a.count);
}

const isKids = (p: Product) => /اطفال/.test(norm(p.description));

// «برنس اطفال ... من سن 2 حتي 12» → «2 لـ12 سنة». لو الاسم مش فيه السن، مبنكتبش سن.
function agesOf(items: Product[]) {
  for (const p of items) {
    const t = norm(titleOf(p.description));
    const m = t.match(/من سن\s*(\d+)\s*(?:حتي|حتى|الي|إلي|لـ|ل)\s*(\d+)/);
    if (m) return `${m[1]} لـ${m[2]} سنة`;
  }
  return "";
}

// المقاس المكتوب في اسم المنتج (60×120 وأمثاله) — نفس اللي العميل بيقراه في الكارت
const sizeOf = (p: Product) => {
  const m = norm(titleOf(p.description)).match(/(\d{2,3})\s*[×x]\s*(\d{2,3})/);
  return m ? `${m[1]}×${m[2]}` : "";
};
function sizeStats(items: Product[]) {
  const m = new Map<string, number>();
  let sized = 0;
  for (const p of items) {
    const s = sizeOf(p);
    if (!s) continue;
    sized++;
    m.set(s, (m.get(s) ?? 0) + 1);
  }
  const list = [...m.entries()].sort((a, b) => b[1] - a[1]) as [string, number][];
  return { sized, list };
}

// الماركات: اسم الماركة بيتطابق مع نص المنتج، والأرقام كلها محسوبة.
// كل ماركة بتتحسب لوحدها (منتج واحد ممكن يكون مكتوب فيه ماركتين، وده بيظهر في الأطقم المخلوطة)،
// فمجموع الماركات مش لازم يساوي عدد منتجات القسم — عشان كده مفيش إجمالي بيتكتب جنبهم.
const BRANDS: Record<string, string[]> = {
  "برنس-وبشكير": ["الزهار", "جوبير", "ذا بوس", "السروجي"],
  "فوطه": ["جكار", "السروجي", "بوس", "جوبير", "ديوريل", "ميلانو", "أنستا", "الزهار"],
};

type BrandBucket = Bucket & { name: string; firstId: number | null };
function brandStats(items: Product[], names: string[]): BrandBucket[] {
  return names
    .map((name) => {
      const key = norm(name);
      const list = items.filter((p) => norm(p.description).includes(key));
      return { name, firstId: list[0]?.id ?? null, ...bucketOf(list) };
    })
    .filter((b) => b.count > 0)
    .sort((a, b) => b.count - a.count);
}

// كتالوج الأقسام مرة واحدة في الريكوست — نفس قراءة الصفحة، مش قراءة زيادة
const catalogue = cache(async () => categoriesOf(await getProducts()));
const catOf = async (slug: string) => (await catalogue()).find((c) => c.slug === slug) ?? null;



// ===== الأقسام التانية: نفس الشكل، ومحتوى كل قسم مبني على أرقام كتالوجه =====
type Guide = {
  h2: string;
  intro: string;
  h3: string;
  rows?: { label: string; text: string }[];
  paras?: string[];
  brands: string;
  faqs: { q: string; a: string }[];
  links: { href: string; label: string }[];
};

const GUIDES: Record<string, Guide> = {
  "طقم-سرير": {
    h2: "أطقم سرير جملة من المصنع — المقاسات والموديلات",
    intro: "الفرق بين الأطقم في الغالب عدد القطع والمقاس مش الخامة: طقم 4 قطع للسرير الكبير و6 قطع للمقاس الأكبر، وفيه 34 موديل أطفال بمقاسات أصغر.",
    h3: "الأطقم اللي بنبيعها",
    rows: [
      { label: "طقم 4 قطع:", text: "103 موديل، من 275 إلى 1,175 ج.م — أكتر طقم متوفر." },
      { label: "طقم 6 قطع:", text: "32 موديل، من 430 إلى 1,505 ج.م — المقاس الأكبر." },
      { label: "طقم 5 قطع:", text: "13 موديل، من 470 إلى 765 ج.م." },
      { label: "أطقم 3 و8 قطع:", text: "موديلين، بـ365 و495 ج.م." },
    ],
    brands: "جوبير (19 موديل، 275–1,095 ج.م)، البشاير (42، 395–815)، كريستال (8، 585–1,095)، مورانو (7، 405–605).",
    faqs: [
      { q: "سعر طقم سرير 4 قطع كام؟", a: "من 275 إلى 1,175 ج.م، وفيه 103 موديلات بالمقاس ده في القسم." },
      { q: "إيه الفرق بين 4 قطع و6 قطع؟", a: "الـ4 قطع 103 موديلات وبيبدأ من 275 ج.م، والـ6 قطع 32 موديل وبيمتد لغاية 1,505 ج.م للمقاس الأكبر." },
      { q: "عندكم أطقم سرير أطفال؟", a: "34 موديل أطفال، أسعارها في صفحة كل منتج." },
    ],
    links: [
      { href: "/category/كوفرته-فايبر", label: "كوفرتات فايبر" },
      { href: "/category/لحاف", label: "لحاف من المصنع" },
      { href: "/category/بطانيه", label: "بطاطين جملة" },
      { href: "/bride", label: "أطقم سرير جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "بشكير": {
    h2: "بشاكير قطن جملة من المصنع — المقاسات والأسعار",
    intro: "عندنا 25 موديل بشكير، من 110 إلى 660 ج.م، وأغلب الموديلات قطن. البشكير بيتباع بالقطعة مش بالطقم، وفيه موديل «بشكير بحر» بمقاس أكبر.",
    h3: "اللي بتفرق بين موديل وموديل",
    paras: [
      "السعر بيعلى مع المقاس ووزن القطعة، مش مع عدد القطع: موديلات القطعة الواحدة تبدأ من 110 ج.م، والموديلات الأكبر بتوصل 660 ج.م.",
    ],
    brands: "جكار (6 موديلات، 215–600 ج.م)، السروجي (5، 595–660)، الزهار (3، 215–490)، جوبير (3، 240–440).",
    faqs: [
      { q: "سعر البشكير كام؟", a: "من 110 إلى 660 ج.م حسب المقاس والخامة، وفيه 25 موديل في القسم." },
      { q: "إيه الفرق بين البشكير والبرنس؟", a: "البشكير قطعة واحدة بمقاس أصغر، والبرنس بيتغطى بيه بعد الحمام وبيتباع في أطقم 6 و8 قطع في قسم البرانس." },
      { q: "عندكم بشكير بحر؟", a: "أيوه، موديل بشكير بحر موجود في القسم بمقاس أكبر." },
    ],
    links: [
      { href: "/category/فوطه", label: "فوط حمام جملة" },
      { href: "/category/برنس-وبشكير", label: "برانس وبشاكير" },
      { href: "/bride", label: "بشاكير جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "فوطه-تواليت-ومطبخ": {
    h2: "فوط تواليت وفوط مطبخ جملة من المصنع",
    intro: "عندنا 35 موديل في القسم، من 95 إلى 425 ج.م، بينهم فوط تواليت (19 موديل) وفوط مطبخ (11 موديل). الفرق بينهم في المقاس والاستخدام، ومقاس 33×33 بيتكرر في التواليت.",
    h3: "الأطقم",
    rows: [
      { label: "طقم 6 قطع:", text: "22 موديل، من 95 إلى 425 ج.م — أكتر طقم متوفر." },
      { label: "طقم 12 قطعة:", text: "3 موديلات، من 95 إلى 370 ج.م." },
      { label: "طقم 5 قطع:", text: "4 موديلات، من 350 إلى 360 ج.م." },
      { label: "أطقم 3 و4 قطع:", text: "4 موديلات، من 150 إلى 285 ج.م." },
    ],
    brands: "ديوريل (8 موديلات، 150–425 ج.م)، بوس (2، 175–285)، وجوليا في فوط المطبخ.",
    faqs: [
      { q: "سعر طقم فوط تواليت 6 قطع كام؟", a: "من 95 إلى 425 ج.م، وفيه 22 موديل بالعدد ده." },
      { q: "إيه الفرق بين فوط التواليت وفوط المطبخ؟", a: "فوط التواليت بمقاس 33×33 للحمام، وفوط المطبخ أكبر وبتتستخدم في المطبخ؛ الاتنين في نفس القسم." },
      { q: "فيه أطقم 12 قطعة؟", a: "أيوه، 3 موديلات، من 95 إلى 370 ج.م." },
    ],
    links: [
      { href: "/category/فوطه", label: "فوط حمام جملة" },
      { href: "/category/بشكير", label: "بشاكير من المصنع" },
      { href: "/bride", label: "فوط جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "لحاف": {
    h2: "لحاف جملة من المصنع — المقاسات والأسعار",
    intro: "عندنا 62 موديل لحاف، من 425 إلى 3,290 ج.م. الفرق بين الموديلات عدد القطع والمقاس، وفيه 21 موديل أطفال.",
    h3: "الأطقم",
    rows: [
      { label: "لحاف 3 قطع:", text: "28 موديل، من 900 إلى 2,345 ج.م." },
      { label: "لحاف 4 قطع:", text: "27 موديل، من 990 إلى 3,290 ج.م — أعلى سعر في القسم." },
      { label: "لحاف 5 و6 قطع:", text: "3 موديلات، من 1,155 إلى 1,925 ج.م." },
    ],
    brands: "الفرعونية (14 موديل، 1,485–3,290 ج.م)، الصفا (6، 1,090–1,780).",
    faqs: [
      { q: "سعر لحاف كبير كام؟", a: "من 900 إلى 3,290 ج.م حسب عدد القطع، وأغلب الموديلات 3 و4 قطع." },
      { q: "إيه الفرق بين 3 و4 قطع؟", a: "الـ3 قطع 28 موديل من 900 ج.م، والـ4 قطع 27 موديل من 990 ج.م وبيمتد لغاية 3,290 ج.م." },
      { q: "عندكم لحاف أطفال؟", a: "21 موديل أطفال في القسم." },
    ],
    links: [
      { href: "/category/بطانيه", label: "بطاطين جملة من المصنع" },
      { href: "/category/دفايه", label: "دفايات سرير" },
      { href: "/category/كوفرته-فايبر", label: "كوفرتات فايبر" },
      { href: "/bride", label: "لحاف جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "كوفرته-بيكا": {
    h2: "كوفرتات بيكا جملة من المصنع — الأطقم والأسعار",
    intro: "عندنا 39 موديل كوفرتة بيكا، من 310 إلى 1,705 ج.م. فيه كوفرتة لوحدها، وفيه 10 موديلات بتيجي معاها طقم سرير في عرض واحد.",
    h3: "الأطقم",
    rows: [
      { label: "طقم 4 قطع:", text: "8 موديلات، من 650 إلى 1,450 ج.م." },
      { label: "طقم 6 قطع:", text: "6 موديلات، من 920 إلى 1,505 ج.م." },
      { label: "طقم 5 قطع:", text: "5 موديلات، من 1,080 إلى 1,705 ج.م." },
      { label: "أطقم 3 و8 قطع:", text: "5 موديلات، من 590 إلى 1,520 ج.م." },
    ],
    brands: "بيركال (9 موديلات، 730–1,505 ج.م)، وموديلات مليكة في الأطقم الكبيرة. وفيه 12 موديل أطفال.",
    faqs: [
      { q: "سعر كوفرتة بيكا كام؟", a: "من 310 إلى 1,705 ج.م حسب الطقم، و4 قطع بيبدأ من 650 ج.م." },
      { q: "إيه الفرق بين 4 و5 قطع؟", a: "الـ4 قطع 8 موديلات من 650 ج.م، والـ5 قطع 5 موديلات من 1,080 لغاية 1,705 ج.م." },
      { q: "فيه كوفرتة بيكا مع طقم سرير؟", a: "أيوه، 10 موديلات في القسم بتيجي كوفرتة + طقم سرير في عرض واحد." },
    ],
    links: [
      { href: "/category/كوفرته-فايبر", label: "كوفرتات فايبر" },
      { href: "/category/طقم-سرير", label: "أطقم سرير" },
      { href: "/category/لحاف", label: "لحاف من المصنع" },
      { href: "/bride", label: "كوفرتات جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "مفرش-قطيفه": {
    h2: "مفارش سرير قطيفة جملة من المصنع",
    intro: "عندنا 31 موديل مفرش قطيفة، من 1,005 إلى 2,195 ج.م. الفرق بين الموديلات عدد القطع والمقاس، وفيه 14 موديل أطفال.",
    h3: "الأطقم",
    rows: [
      { label: "مفرش 4 قطع:", text: "15 موديل، من 1,005 إلى 1,790 ج.م." },
      { label: "مفرش 6 قطع:", text: "14 موديل، من 1,245 إلى 2,195 ج.م — المقاس الأكبر." },
    ],
    brands: "جوتشي (16 موديل، 1,005–1,925 ج.م).",
    faqs: [
      { q: "سعر مفرش قطيفة كام؟", a: "من 1,005 إلى 2,195 ج.م، وفيه 31 موديل في القسم." },
      { q: "إيه الفرق بين 4 و6 قطع؟", a: "الـ4 قطع 15 موديل من 1,005 ج.م، والـ6 قطع 14 موديل من 1,245 ج.م وبيمتد لغاية 2,195 ج.م." },
      { q: "عندكم مفارش قطيفة أطفال؟", a: "14 موديل أطفال في القسم." },
    ],
    links: [
      { href: "/category/مفرش-سوفت", label: "مفارش سرير سوفت" },
      { href: "/category/طقم-سرير", label: "أطقم سرير" },
      { href: "/category/لحاف", label: "لحاف للشتا" },
      { href: "/bride", label: "مفارش جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "مفرش-سوفت": {
    h2: "مفارش سرير سوفت جملة من المصنع",
    intro: "عندنا 40 موديل مفرش سوفت، من 385 إلى 1,540 ج.م. المقاسات من 3 قطع لغاية 10 قطع، وفيه 17 موديل أطفال.",
    h3: "المقاسات اللي موجودة",
    rows: [
      { label: "3 و4 قطع:", text: "18 موديل، من 425 إلى 1,085 ج.م." },
      { label: "6 قطع:", text: "6 موديلات، من 560 إلى 1,320 ج.م." },
      { label: "8 قطع:", text: "4 موديلات، من 650 إلى 1,540 ج.م — أعلى سعر." },
      { label: "5 و7 و10 قطع:", text: "11 موديل، من 815 إلى 1,265 ج.م." },
    ],
    brands: "دانتيل (20 موديل، 715–1,155 ج.م).",
    faqs: [
      { q: "سعر مفرش سوفت كام؟", a: "من 385 إلى 1,540 ج.م حسب عدد القطع." },
      { q: "إيه الفرق بين 3 و4 قطع؟", a: "الـ3 قطع 9 موديلات من 495 ج.م، والـ4 قطع 9 موديلات من 425 ج.م — الفرق في المقاس." },
      { q: "عندكم مفارش سوفت أطفال؟", a: "17 موديل أطفال في القسم." },
    ],
    links: [
      { href: "/category/مفرش-قطيفه", label: "مفارش قطيفة" },
      { href: "/category/طقم-سرير", label: "أطقم سرير" },
      { href: "/bride", label: "مفارش جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
  "طقم-مطبوع": {
    h2: "أطقم سرير مطبوعة جملة من المصنع",
    intro: "عندنا 31 موديل طقم مطبوع، من 165 إلى 655 ج.م. الفرق بين الأطقم عدد القطع، وفيه 13 موديل أطفال.",
    h3: "الأطقم",
    rows: [
      { label: "طقم 4 قطع:", text: "12 موديل، من 230 إلى 655 ج.م." },
      { label: "طقم 6 قطع:", text: "9 موديلات، من 250 إلى 505 ج.م." },
    ],
    brands: "كرانيش (3 موديلات، 655 ج.م)، ثري (3، 230–295)، مورانو (موديل بـ565 ج.م).",
    faqs: [
      { q: "سعر طقم سرير مطبوع كام؟", a: "من 165 إلى 655 ج.م، وفيه 31 موديل في القسم." },
      { q: "إيه الفرق بين 4 و6 قطع؟", a: "الـ4 قطع 12 موديل من 230 ج.م، والـ6 قطع 9 موديلات من 250 إلى 505 ج.م." },
      { q: "عندكم أطقم مطبوعة أطفال؟", a: "13 موديل أطفال في القسم." },
    ],
    links: [
      { href: "/category/طقم-سرير", label: "أطقم سرير" },
      { href: "/category/كوفرته-فايبر", label: "كوفرتات فايبر" },
      { href: "/bride", label: "أطقم جهاز العروسة" },
      { href: "/mahalla", label: "مفروشات المحلة الكبرى" },
    ],
  },
};

function GenericGuide({ g, count, min, max }: { g: Guide; count: number; min: number; max: number }) {
  return (
    <section className="mt-8 sm:mt-10 max-w-3xl">
      <h2 className="text-xl font-extrabold mb-3">{g.h2}</h2>
      <p className="text-gray-700 leading-loose mb-4">
        عندنا {count} موديل في القسم، من {money(min)} إلى {money(max)}. {g.intro}
      </p>
      <h3 className="text-lg font-extrabold mb-2">{g.h3}</h3>
      {g.rows && (
        <ul className="text-gray-700 leading-loose mb-4 space-y-1">
          {g.rows.map((r) => (<li key={r.label}><strong>{r.label}</strong> {r.text}</li>))}
        </ul>
      )}
      {g.paras?.map((t) => (<p key={t} className="text-gray-700 leading-loose mb-4">{t}</p>))}
      <p className="text-gray-700 leading-loose mb-4">الماركات اللي في القسم: {g.brands}</p>
      <h3 className="text-lg font-extrabold mb-2">أسئلة بتتكرر</h3>
      <div className="space-y-3 mb-5">
        {g.faqs.map((f, i) => (<FaqItem key={f.q} q={f.q} a={f.a} open={i === 0} />))}
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {g.links.map((l) => (<Link key={l.href} href={l.href} className={chip}>{l.label}</Link>))}
      </div>
    </section>
  );
}

export default async function CategoryGuide({ slug, count, min, max }: Props) {
  if (slug === "فوطه") {
    const cat = await catOf(slug);
    const items = cat?.items ?? [];
    const sets = setsOf(items);
    const kids = bucketOf(items.filter(isKids));
    const brands = brandStats(items, BRANDS["فوطه"]);
    const sizes = sizeStats(items);
    const four = sets.find((s) => s.pieces === 4);
    const fourSizes = four ? sizeStats(four.items) : null;
    const most = sets[0];

    const faqs: { q: string; a: string }[] = [];
    if (four) faqs.push({ q: "سعر طقم فوط 4 قطع كام؟", a: `${modelsWithSpan(four)}، وهو أكتر طقم متوفر في القسم.` });
    faqs.push({ q: "فوط المحلة الكبرى بتتباع جملة وقطاعي؟", a: "الاتنين. الأسعار المعروضة للقطاعي بسعر المصنع، والجملة للتجار بخصم أكبر حسب الكمية، وتفاصيل الكميات بنبعتها على واتساب." });
    if (sets.length > 1) {
      // المقارنة بين أكتر طقمين متوفرين في القسم (مش أصغر وأكبر عدد قطع)
      const pair = sets.slice(0, 2).sort((a, b) => a.pieces - b.pieces);
      const lo = pair[0];
      const hi = pair[1];
      faqs.push({ q: `إيه الفرق بين ${lo.pieces} قطع و${hi.pieces} قطع؟`, a: `الـ${lo.pieces} قطع ${modelsWithSpan(lo)}، والـ${hi.pieces} قطع ${modelsWithSpan(hi)}.` });
    }
    if (most) faqs.push({ q: "أختار فوط جهاز العروسة إزاي؟", a: `ابدأ بأكتر طقم متوفر في القسم (${most.pieces} قطع، ${modelsWithSpan(most)})، وبعدين اختار المقاس والخامة والماركة حسب ميزانيتك.` });
    if (kids.count > 0) faqs.push({ q: "عندكم فوط أطفال؟", a: `أيوه، ${modelsWithSpan(kids)}، والمقاسات الصغيرة مكتوبة في اسم الموديل.` });

    return (
      <section className="mt-8 sm:mt-10 max-w-3xl">
        <h2 className="text-xl font-extrabold mb-3">فوط حمام جملة وقطاعي بسعر المصنع — فوط المحلة الكبرى والأطقم</h2>
        <p className="text-gray-700 leading-loose mb-4">
          عندنا {count} موديل فوط حمام، أسعارها من {money(min)} إلى {money(max)}. الفرق بين الموديلات في الغالب
          هو عدد القطع والمقاس والخامة، وفيه أطقم قطن وموديلات من ماركات مختلفة. إحنا من مصانع الفوط في المحلة الكبرى،
          فالأسعار المعروضة للقطاعي بسعر المصنع، والبيع بالجملة للتجار بخصم أكبر حسب الكمية.
        </p>
        <h3 className="text-lg font-extrabold mb-2">الأطقم اللي بنبيعها</h3>
        <ul className="text-gray-700 leading-loose mb-4 space-y-1">
          {sets.map((s) => (
            <li key={s.pieces}><strong>طقم {s.pieces} قطع:</strong> {modelsWithSpan(s)}{s === most ? " — أكتر طقم متوفر" : ""}.</li>
          ))}
        </ul>
        {sizes.list.length > 0 && (
          <>
            <h3 className="text-lg font-extrabold mb-2">المقاسات اللي في القسم</h3>
            <p className="text-gray-700 leading-loose mb-4">
              المقاس مكتوب في اسم {sizes.sized} موديل من أصل {count} في القسم، وأكتر مقاس متكرر {sizes.list[0][0]} ({sizes.list[0][1]} موديل)
              {sizes.list.length > 1 ? `، وبعده ${sizes.list.slice(1, 4).map(([sz, c]) => `${sz} (${c})`).join(" و")}` : ""}.
              {fourSizes && fourSizes.list.length > 0 ? ` وفي طقم 4 قطع تحديدًا: ${fourSizes.sized} من ${models(four!.count)} مكتوب في اسمهم مقاس، وأكترهم ${fourSizes.list[0][0]} (${fourSizes.list[0][1]} موديل).` : ""}
              {kids.count > 0 ? ` وفيه فوط أطفال في ${models(kids.count)}.` : ""}
            </p>
          </>
        )}
        {brands.length > 0 && (
          <>
            <h3 className="text-lg font-extrabold mb-2">الماركات الموجودة في القسم</h3>
            <p className="text-gray-700 leading-loose mb-4">
              {brands.map((b) => `${b.name} (${modelsWithSpan(b)})`).join("، ")}. كل ماركة بأسعارها في صفحة المنتج.
            </p>
          </>
        )}
        <h3 className="text-lg font-extrabold mb-2">أسئلة بتتكرر</h3>
        <div className="space-y-3 mb-5">
          {faqs.map((f, i) => (<FaqItem key={f.q} q={f.q} a={f.a} open={i === 0} />))}
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/category/برنس-وبشكير" className={chip}>برانس وبشاكير جملة وقطاعي</Link>
          <Link href="/category/بشكير" className={chip}>بشاكير حمام من المصنع</Link>
          <Link href="/category/فوطه-تواليت-ومطبخ" className={chip}>فوط تواليت ومطبخ</Link>
          <Link href="/category/بطانيه" className={chip}>بطاطين جملة من المصنع</Link>
          <Link href="/category/دفايه" className={chip}>دفايات سرير بسعر المصنع</Link>
          <Link href="/bride" className={chip}>فوط جهاز العروسة</Link>
          <Link href="/mahalla" className={chip}>مفروشات المحلة الكبرى</Link>
        </div>
      </section>
    );
  }

  if (slug === "دفايه") {
    return (
      <section className="mt-8 sm:mt-10 max-w-3xl">
        <h2 className="text-xl font-extrabold mb-3">دفايات سرير جملة من المصنع — المقاسات والأسعار</h2>
        <p className="text-gray-700 leading-loose mb-4">
          عندنا {count} موديل دفاية سرير، من {money(min)} إلى {money(max)}. الدفاية بتتحدد بعدد القطع: طقم 4 قطع
          للسرير الفردي، وطقم 6 قطع للسرير الكبير.
        </p>
        <h3 className="text-lg font-extrabold mb-2">الأطقم</h3>
        <ul className="text-gray-700 leading-loose mb-4 space-y-1">
          <li><strong>طقم 4 قطع:</strong> 19 موديل، من 570 إلى 1,175 ج.م.</li>
          <li><strong>طقم 6 قطع:</strong> 14 موديل، من 835 إلى 1,505 ج.م — المقاس الأكبر.</li>
          <li><strong>أطقم أكبر:</strong> موديلات 3 و8 و10 قطع من 800 إلى 1,080 ج.م.</li>
        </ul>
        <p className="text-gray-700 leading-loose mb-4">
          الماركات اللي في القسم: الفخر (10 موديلات، 690–1,190 ج.م)، مورانو (9)، نانا (6)، بركال (5).
          وفيه 5 موديلات مضلعة، و20 موديل أطفال.
        </p>
        <h3 className="text-lg font-extrabold mb-2">أسئلة بتتكرر</h3>
        <div className="space-y-3 mb-5">
          <FaqItem open q="سعر دفاية سرير كبيرة كام؟" a="طقم 6 قطع من 835 إلى 1,505 ج.م، وطقم 4 قطع من 570 إلى 1,175 ج.م." />
          <FaqItem q="فيه دفايات مضلعة؟" a="أيوه، 5 موديلات مضلعة في القسم، وأسعارها في صفحة كل منتج." />
          <FaqItem q="عندكم دفايات أطفال؟" a="20 موديل أطفال، من 140 ج.م وطالع." />
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/category/بطانيه" className={chip}>بطاطين جملة من المصنع</Link>
          <Link href="/category/لحاف" className={chip}>لحاف للشتا</Link>
          <Link href="/category/كوفرته-فايبر" className={chip}>كوفرتات فايبر</Link>
          <Link href="/bride" className={chip}>دفايات جهاز العروسة</Link>
          <Link href="/mahalla" className={chip}>مفروشات المحلة الكبرى</Link>
        </div>
      </section>
    );
  }

  if (slug === "كوفرته-فايبر") {
    return (
      <section className="mt-8 sm:mt-10 max-w-3xl">
        <h2 className="text-xl font-extrabold mb-3">كوفرتات فايبر جملة من المصنع — المقاسات والأسعار</h2>
        <p className="text-gray-700 leading-loose mb-4">
          عندنا {count} موديل كوفرتة فايبر، من {money(min)} إلى {money(max)}. الفرق بين الموديلات هو عدد القطع
          والمقاس، وفيه 26 موديل أطفال بمقاسات أصغر.
        </p>
        <h3 className="text-lg font-extrabold mb-2">الأطقم</h3>
        <ul className="text-gray-700 leading-loose mb-4 space-y-1">
          <li><strong>طقم 3 قطع:</strong> 26 موديل، من 580 إلى 2,145 ج.م — أكتر طقم متوفر.</li>
          <li><strong>طقم 4 قطع:</strong> 21 موديل، من 510 إلى 1,900 ج.م.</li>
          <li><strong>طقم 6 قطع:</strong> 6 موديلات، من 750 إلى 1,485 ج.م.</li>
        </ul>
        <p className="text-gray-700 leading-loose mb-4">
          الماركات الموجودة: مريومة (11 موديل، 755–1,265 ج.م)، ديوريل (5)، جوبير (3)، الفخر (2).
        </p>
        <h3 className="text-lg font-extrabold mb-2">أسئلة بتتكرر</h3>
        <div className="space-y-3 mb-5">
          <FaqItem open q="سعر كوفرتة فايبر كام؟" a="من 510 إلى 2,145 ج.م حسب الطقم والمقاس، والـ3 قطع بيبدأ من 580 ج.م." />
          <FaqItem q="إيه الفرق بين 3 قطع و4 قطع؟" a="الـ4 قطع بيبدأ أرخص (510 ج.م) وفيه 21 موديل، والـ3 قطع فيه 26 موديل وبيمتد لغاية 2,145 ج.م." />
          <FaqItem q="عندكم كوفرتات أطفال؟" a="26 موديل أطفال، من 510 ج.م وطالع." />
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/category/كوفرته-بيكا" className={chip}>كوفرتات بيكا</Link>
          <Link href="/category/لحاف" className={chip}>لحاف من المصنع</Link>
          <Link href="/category/طقم-سرير" className={chip}>أطقم سرير</Link>
          <Link href="/bride" className={chip}>كوفرتات جهاز العروسة</Link>
          <Link href="/mahalla" className={chip}>مفروشات المحلة الكبرى</Link>
        </div>
      </section>
    );
  }

  if (slug === "برنس-وبشكير") {
    const cat = await catOf(slug);
    const items = cat?.items ?? [];
    const sets = setsOf(items);
    const individual = bucketOf(items.filter((p) => norm(titleOf(p.description)).includes("فرداني")));
    const kidsBucket = items.filter(isKids);
    const kids = bucketOf(kidsBucket);
    const ages = agesOf(kidsBucket);
    const brands = brandStats(items, BRANDS["برنس-وبشكير"]);
    const towels = (await catOf("بشكير"))?.count ?? null;
    const brand = (name: string) => brands.find((b) => b.name === name);
    const zahhar = brand("الزهار");
    const sorogy = brand("السروجي");

    const faqs: { q: string; a: string }[] = [];
    if (sorogy) faqs.push({ q: "سعر برنس السروجي كام؟", a: `برنس السروجي ${span(sorogy)} (${models(sorogy.count)} في القسم).` });
    if (zahhar) faqs.push({ q: "سعر برنس الزهار كام؟", a: `موديلات الزهار في القسم ${models(zahhar.count)}، ${span(zahhar)}، والسعر بيختلف بعدد القطع والخامة.` });
    if (sets.length > 1) {
      const pair = sets.slice(0, 2).sort((a, b) => a.pieces - b.pieces);
      const lo = pair[0];
      const hi = pair[1];
      faqs.push({ q: `إيه الفرق بين برنس ${lo.pieces} قطع و${hi.pieces} قطع؟`, a: `الـ${lo.pieces} قطع ${modelsWithSpan(lo)}، والـ${hi.pieces} قطع ${modelsWithSpan(hi)}.` });
    }
    if (kids.count > 0) faqs.push({ q: "فيه برنس أطفال؟", a: `أيوه، ${modelsWithSpan(kids)}${ages ? `، ومقاساته ${ages}` : ""}.` });
    faqs.push({ q: "بتبيعوا جملة وقطاعي؟", a: "الاتنين. الأسعار المعروضة للقطاعي بسعر المصنع، والجملة للتجار بخصم أكبر حسب الكمية، وتفاصيل الكميات بنبعتها على واتساب." });
    faqs.push({ q: "البرنس ينفع لجهاز العروسة؟", a: "أطقم البرنس هي اللي بتتجهز بيها العرايس غالبًا، ولو بتجهز جهاز كامل شوف عروض العروسة الجاهزة من الرابط اللي تحت." });
    faqs.push({ q: "عندكم بشكير لوحده؟", a: `القسم فيه برانس وبشاكير مع بعض، وفيه قسم بشاكير لوحده${towels !== null ? ` فيه ${models(towels)}` : ""}.` });

    return (
      <section className="mt-8 sm:mt-10 max-w-3xl">
        <h2 className="text-xl font-extrabold mb-3">برانس وبشاكير جملة وقطاعي بسعر المصنع — دليل القطع والسعر</h2>
        <p className="text-gray-700 leading-loose mb-4">
          عندنا {count} موديل في القسم، برانس وبشاكير مع بعض، من {money(min)} إلى {money(max)}.
          البرنس بيختلف بعدد القطع والخامة: فيه فرداني قطعة واحدة{sets.length > 0 ? `، وأطقم ${[...sets].sort((a, b) => a.pieces - b.pieces).map((s) => `${s.pieces} قطع`).join(" و")}` : ""}، وقطن وقطيفة، وكبير وأطفال.
          الأسعار المعروضة للقطاعي بسعر المصنع، والبيع بالجملة للتجار بخصم أكبر حسب الكمية.
        </p>
        <h3 className="text-lg font-extrabold mb-2">البرانس</h3>
        <ul className="text-gray-700 leading-loose mb-4 space-y-1">
          {sets.map((s) => (
            <li key={s.pieces}><strong>برنس {s.pieces} قطع:</strong> {modelsWithSpan(s)}{s === sets[0] ? " — أكتر عدد موديلات في القسم" : ""}.</li>
          ))}
          {individual.count > 0 && <li><strong>برنس فرداني:</strong> {modelsWithSpan(individual)} للاستخدام الشخصي اليومي.</li>}
          {kids.count > 0 && <li><strong>برنس أطفال:</strong> {modelsWithSpan(kids)}{ages ? `، من سن ${ages}` : ""}.</li>}
        </ul>
        {brands.length > 0 && (
          <p className="text-gray-700 leading-loose mb-4">
            الماركات الموجودة: {brands.map((b) => `${b.name} (${modelsWithSpan(b)})`).join("، ")}.
          </p>
        )}
        <h3 className="text-lg font-extrabold mb-2">أسئلة بتتكرر</h3>
        <div className="space-y-3 mb-5">
          {faqs.map((f, i) => (<FaqItem key={f.q} q={f.q} a={f.a} open={i === 0} />))}
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {sorogy?.firstId && <Link href={`/product/${sorogy.firstId}`} className={chip}>سعر برنس السروجي</Link>}
          <Link href="/category/فوطه" className={chip}>فوط حمام جملة وقطاعي</Link>
          <Link href="/category/بشكير" className={chip}>بشاكير من المصنع</Link>
          <Link href="/category/بطانيه" className={chip}>بطاطين جملة من المصنع</Link>
          <Link href="/bride" className={chip}>برانس جهاز العروسة</Link>
          <Link href="/mahalla" className={chip}>مفروشات المحلة الكبرى</Link>
        </div>
      </section>
    );
  }

  const g = GUIDES[slug];
  if (g) return <GenericGuide g={g} count={count} min={min} max={max} />;

  return null;
}
