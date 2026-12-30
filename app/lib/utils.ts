// بيانات المصنع في مكان واحد: لو الرقم أو العنوان اتغير، عدّله هنا بس
export const SITE = {
  name: "مصنع الصفا",
  tagline: "للمفروشات وتجارة الجملة",
  phoneLocal: "01132877010",
  phoneIntl: "201132877010",
  address: "المحلة الكبرى، محافظة الغربية",
  addressFull: "المحلة الكبرى، محافظة الغربية",
  hours: "السبت – الخميس: 9:00 ص – 9:00 م، الجمعة: مغلق",
};

export const telLink = `tel:+${SITE.phoneIntl}`;
export const waLink = (text?: string) =>
  `https://wa.me/${SITE.phoneIntl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const mapsLink = "https://www.google.com/maps?cid=2118011694704243197";

// توحيد الحروف العربية والأرقام عشان البحث يطلع نتايج صح
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/\s+/g, " ")
    .trim();
}

// عنوان المنتج = الجزء اللي قبل علامة | في الوصف. مستخدم في الكروت والبحث والفواتير وفي الـ SEO.

// الألوان بتيجي من سطر في وصف المنتج بالشكل: «الألوان: أزرق، بيج، رمادي»
// مفيش سطر زي ده = مفيش ألوان، والصفحة بتشتغل زي ما هي بالظبط.
export function colorsOf(description: string): string[] {
  const parts = (description ?? "").split("|").map((s) => s.trim());
  for (const p of parts) {
    const m = p.match(/^الألوان\s*[:：]\s*(.+)$/);
    if (m) return m[1].split(/[،,]/).map((x) => x.trim()).filter(Boolean);
  }
  return [];
}
export function isColorsLine(part: string) {
  return /^الألوان\s*[:：]/.test(part.trim());
}
// درجة اللون الحقيقية للدايرة — نفس أسماء الألوان اللي بتتكتب في الوصف
export const COLOR_HEX: Record<string, string> = {
  "أبيض": "#FFFFFF",
  "سكري": "#F3EADA",
  "بيج": "#D9C4A3",
  "بمبي": "#F2A0B5",
  "موف": "#B49BD8",
  "رمادي": "#9AA0A6",
  "كحلي": "#1E2A4A",
  "سماوي": "#8CCBE8",
  "تركواز": "#35C4C0",
  "زيتي": "#6E7B3C",
  "أخضر": "#4C9A5A",
  "أحمر": "#C62828",
  "نبيتي": "#7A1F3D",
  "برتقالي": "#E8730C",
  "أصفر": "#F2C230",
  "بني": "#7A5540",
  "أسود": "#1A1A1A",
  // الاتنين دول مسحوبين من صور المنتج نفسه (دفايات مورانو)
  "رصاصي": "#9DA6A6",
  "كشمير": "#C4A7A6",
  // كلمات أودي كتبها بنفسه في ملف الألوان (٢٩ ديسمبر): نفس الكلمة من غير همزة، ولون جديد
  "احمر": "#C62828",   // نفس «أحمر» بالظبط، مكتوبة من غير همزة
  "بترولي": "#2E6E73", // بترولي: أزرق مخضرّ غامق — اللون ده محتاج تأكيد أودي
};
export const hexOf = (c: string) => COLOR_HEX[(c ?? "").trim()] || "#CBD5E1";

export function titleOf(d: string) {
  return (d ?? "").split("|")[0].trim();
}

// تحويل السعر لرقم سواء كان "1,250" أو "١٢٥٠" أو "1250 ج.م"
// (Number("1,250") بيدّي NaN وده كان سبب الترتيب الغلط)
// منتج من غير سعر متحدد (0 أو فاضي): بنعرض «السعر عند الطلب» وبنمنع إضافته للسلة
export const PRICE_ON_REQUEST = "السعر عند الطلب";
export const pricedOf = (v: string | number): number | null => {
  const n = parsePrice(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

// سعر للعرض: فواصل إنجليزي (12,500) مهما كان السعر متخزّن رقم أو نص.
// كل مكان بيعرض سعر للعميل بيستخدم الدالة دي بدل ما يكتب الرقم بإيده.
export const fmtPrice = (v: string | number | null | undefined): string => {
  const n = parsePrice((v ?? "") as string | number);
  return Number.isFinite(n) ? n.toLocaleString("en-US") : String(v ?? "");
};

export function parsePrice(v: string | number): number {
  if (typeof v === "number") return v;
  const cleaned = norm(String(v).replace(/[٬،,]/g, "").replace(/٫/g, ".")).replace(/[^\d.]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

// سعر المنشور اللي بينزل على الموقع من تليجرام: نفس قاعدة «تعديل كل الأسعار» في لوحة التحكم —
// نسبة زيادة وبعدها تقريب لأقرب ٥ جنيه. السعر اللي بيوصل للموقع هو اللي في الخانة بعد الزيادة،
// مش سعر البوست الأصلي، وبيبان في اللوحة قبل النشر عشان أودي يشوفه ويعدّله لو حب.
export const TG_MARKUP_PCT = 10;
export const TG_ROUND_TO = 5;
export function withMarkup(price: number, pct: number = TG_MARKUP_PCT, roundTo: number = TG_ROUND_TO): number {
  if (!Number.isFinite(price) || price <= 0) return price;
  return Math.round((price * (1 + pct / 100)) / roundTo) * roundTo;
}

// صور المنتجات كلها بتتقرأ من Supabase Storage (البكت product-images). المسارات القديمة (photos/x.jpg)
// بتتحوّل هنا لرابط Supabase، والجديدة روابطها كاملة أصلاً. لو متغير Supabase مش متضبط بنرجع للمسار المحلي.
const SB_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const STORAGE_BASE = SB_URL ? `${SB_URL}/storage/v1/object/public/product-images` : "";
// الصور بقت بتتحمل من دومين الموقع نفسه (/img/...) مش من رابط Supabase المباشر،
// عشان الصورة تتقرأ من Supabase مرة واحدة بس، والباقي من كاش المتصفح والـCDN.
const STORAGE_PATH = "/storage/v1/object/public/product-images/";
export const imgSrc = (p: string) => {
  if (!p) return "";
  if (p.startsWith("data:") || p.startsWith("blob:")) return p;
  // لينك Supabase كامل (الصور الجديدة بتتخزن كده) → بنحوّله لمسار الموقع
  if (SB_URL && p.startsWith(`${SB_URL}${STORAGE_PATH}`)) {
    const rel = p.slice(`${SB_URL}${STORAGE_PATH}`.length);
    return `/img/${rel.split("/").map(encodeURIComponent).join("/")}`;
  }
  // أي لينك خارجي تاني بيفضل زي ما هو
  if (/^(https?:)?\/\//.test(p)) return p;
  const clean = p.replace(/^\/+/, "");
  if (!STORAGE_BASE) return `/${clean}`;
  return `/img/${clean.split("/").map(encodeURIComponent).join("/")}`;
};

// اللوجو محلي في public/photos/logo.png، وصورة الهيرو ملف بيحطه صاحب المتجر بنفسه في public/hero.webp.
// الهيرو بيتحمّل كملف عادي زي ما هو (من غير next/image ومن غير أي ضغط أو تحويل صيغة).
export const LOGO_SRC = "/photos/logo.png";
export const HERO_SRC = "/photos/hero.webp";

// تاريخ بالعربي بتوقيت القاهرة (ثابت عشان مفيش فرق بين السيرفر والمتصفح)
export function formatDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo" });
}
