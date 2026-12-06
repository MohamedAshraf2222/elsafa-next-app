// بيانات المصنع في مكان واحد: لو الرقم أو العنوان اتغير، عدّله هنا بس
export const SITE = {
  name: "مصنع الصفا",
  tagline: "للمفروشات وتجارة الجملة",
  phoneLocal: "01132877010",
  phoneIntl: "201132877010",
  address: "المحلة الكبرى، محافظة الغربية",
};

export const telLink = `tel:+${SITE.phoneIntl}`;
export const waLink = (text?: string) =>
  `https://wa.me/${SITE.phoneIntl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("المحلة الكبرى")}`;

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

// تحويل السعر لرقم سواء كان "1,250" أو "١٢٥٠" أو "1250 ج.م"
// (Number("1,250") بيدّي NaN وده كان سبب الترتيب الغلط)
export function parsePrice(v: string | number): number {
  if (typeof v === "number") return v;
  const cleaned = norm(String(v).replace(/[٬،,]/g, "").replace(/٫/g, ".")).replace(/[^\d.]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}