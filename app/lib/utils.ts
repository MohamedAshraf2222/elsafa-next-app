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

export function parsePrice(v: string | number): number {
  if (typeof v === "number") return v;
  const cleaned = norm(String(v).replace(/[٬،,]/g, "").replace(/٫/g, ".")).replace(/[^\d.]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

// صور المنتجات كلها بتتقرأ من Supabase Storage (البكت product-images). المسارات القديمة (photos/x.jpg)
// بتتحوّل هنا لرابط Supabase، والجديدة روابطها كاملة أصلاً. لو متغير Supabase مش متضبط بنرجع للمسار المحلي.
const SB_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const STORAGE_BASE = SB_URL ? `${SB_URL}/storage/v1/object/public/product-images` : "";
export const imgSrc = (p: string) => {
  if (!p) return "";
  if (/^(https?:)?\/\//.test(p) || p.startsWith("data:") || p.startsWith("blob:")) return p;
  const clean = p.replace(/^\/+/, "");
  return STORAGE_BASE ? `${STORAGE_BASE}/${clean.split("/").map(encodeURIComponent).join("/")}` : `/${clean}`;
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
